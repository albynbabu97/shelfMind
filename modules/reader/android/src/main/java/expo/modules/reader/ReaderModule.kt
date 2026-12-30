package expo.modules.reader

import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.content.ContentValues
import android.provider.MediaStore
import expo.modules.kotlin.functions.Coroutine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean
import javax.net.ssl.HttpsURLConnection

class UpdateProvider : FileProvider()

@Suppress("DEPRECATION")
class ReaderModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)
  private val busy = AtomicBoolean(false)
  private val apk get() = File(context.cacheDir, "readerUpdates/ShelfMind.apk")
  private fun installed() = context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_SIGNATURES)
  private fun verify(code: Int, hash: String) {
    val digest = MessageDigest.getInstance("SHA-256")
    apk.inputStream().buffered().use { stream ->
      val buffer = ByteArray(65536)
      while (true) {
        val n = stream.read(buffer)
        if (n < 0) break
        digest.update(buffer, 0, n)
      }
    }
    require(digest.digest().joinToString("") { "%02x".format(it) } == hash)
    val archive = requireNotNull(context.packageManager.getPackageArchiveInfo(apk.path, PackageManager.GET_SIGNATURES))
    val current = installed()
    require(archive.packageName == context.packageName && archive.versionCode == code && code > current.versionCode)
    val signers = requireNotNull(current.signatures)
    require(signers.isNotEmpty() && signers.contentEquals(archive.signatures))
  }

  override fun definition() = ModuleDefinition {
    Name("ShelfReader")
    Constant("build") { installed().versionCode }
    Constant("version") { installed().versionName ?: "" }
    Events("progress")
    AsyncFunction("widgets") { data: String? -> ReaderWidget.sync(context, data) }
    AsyncFunction("saveCard") Coroutine { path: String ->
      withContext(Dispatchers.IO) {
        require(Build.VERSION.SDK_INT >= 29)
        val file = File(requireNotNull(Uri.parse(path).path)).canonicalFile
        require(listOfNotNull(context.cacheDir, context.externalCacheDir).any { file.parentFile == it.canonicalFile } && file.extension == "png")
        val resolver = context.contentResolver
        val values = ContentValues().apply {
          put(MediaStore.Images.Media.DISPLAY_NAME, "ShelfMind-${System.currentTimeMillis()}.png")
          put(MediaStore.Images.Media.MIME_TYPE, "image/png")
          put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/ShelfMind")
          put(MediaStore.Images.Media.IS_PENDING, 1)
        }
        val dest = requireNotNull(resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values))
        try {
          requireNotNull(resolver.openOutputStream(dest)).use { out -> file.inputStream().use { it.copyTo(out) } }
          values.clear()
          values.put(MediaStore.Images.Media.IS_PENDING, 0)
          resolver.update(dest, values, null, null)
        } catch (e: Exception) {
          resolver.delete(dest, null, null)
          throw e
        }
        true
      }
    }
    AsyncFunction("install") Coroutine { tag: String, code: Int, hash: String, assetId: String, token: String ->
      withContext(Dispatchers.IO) { downloadAndInstall(tag, code, hash, assetId, token) }
    }
  }

  private fun downloadAndInstall(tag: String, code: Int, hash: String, assetId: String, token: String): String {
      require(tag.matches(Regex("android-[0-9]+-[0-9]+")))
      check(busy.compareAndSet(false, true))
      try {
        if (Build.VERSION.SDK_INT >= 26 && !context.packageManager.canRequestPackageInstalls()) {
          context.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:"+context.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
          return "permission"
        }
        apk.parentFile?.mkdirs()
        val authenticated = token.isNotEmpty()
        if (authenticated) require(assetId.matches(Regex("[0-9]+")))
        val url = if (authenticated) URL("https://api.github.com/repos/albynbabu97/shelfMind/releases/assets/$assetId")
          else URL("https://github.com/albynbabu97/shelfMind/releases/download/$tag/ShelfMind-arm64.apk")
        fun connect(target: URL): HttpsURLConnection {
          require(target.protocol == "https")
          return (target.openConnection() as HttpsURLConnection).apply {
            connectTimeout = 20000
            readTimeout = 30000
            instanceFollowRedirects = false
            setRequestProperty("User-Agent", "ShelfMind-Android")
            setRequestProperty("Accept", "application/octet-stream")
          }
        }
        var request = connect(url)
        try {
          if (authenticated) request.setRequestProperty("Authorization", "Bearer $token")
          // GitHub also returns short-lived signed storage URLs. Never forward credentials.
          var hops = 0
          while (request.responseCode in listOf(301,302,303,307,308)) {
            require(++hops <= 4)
            val next = URL(request.url, requireNotNull(request.getHeaderField("Location")))
            request.disconnect()
            request = connect(next)
          }
          require(request.responseCode == 200)
          val size = request.contentLength
          request.inputStream.use { input ->
            apk.outputStream().use { output ->
              val buffer = ByteArray(65536)
              var total = 0
              var last = -1
              while (true) {
                val n = input.read(buffer)
                if (n < 0) break
                total += n
                require(total <= 200000000)
                output.write(buffer, 0, n)
                val pct = if (size > 0) (total * 100L / size).toInt() else 0
                if (pct != last) {
                  sendEvent("progress", mapOf("percent" to pct))
                  last = pct
                }
              }
            }
          }
        } finally { request.disconnect() }
        verify(code, hash)
        val uri = FileProvider.getUriForFile(context, context.packageName+".readerUpdates", apk)
        context.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION))
        return "opened"
      } finally { busy.set(false) }
  }
}
