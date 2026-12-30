package expo.modules.reader

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

class PageWidget : ReaderWidget()
class GoalWidget : ReaderWidget()
class StreakWidget : ReaderWidget()
class ReadingWidget : ReaderWidget()
class LibraryWidget : ReaderWidget()

open class ReaderWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val raw = context.getSharedPreferences("reader", 0).getString("stats", null)
    val data = JSONObject(raw ?: "{}")
    val layout = when(this) {
      is PageWidget -> R.layout.sm_page
      is GoalWidget -> R.layout.sm_goal
      is StreakWidget -> R.layout.sm_streak
      else -> R.layout.sm_widget
    }
    val views = RemoteViews(context.packageName, layout)
    val yesterday = Calendar.getInstance().apply { add(Calendar.DATE, -1) }
    val cutoff = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(yesterday.time)
    val streak = if (data.optString("last") >= cutoff) data.optInt("streak") else 0
    val title = data.optString("title", "Pick a book")
    val lines = when {
      raw == null -> listOf("ShelfMind", "Open app", "Sync your library")
      this is StreakWidget -> listOf("STREAK", "$streak", if (streak == 1) "day" else "days")
      this is PageWidget -> listOf("READING", data.optString("miniPage", "—"), data.optString("miniUnit", ""))
      this is GoalWidget -> listOf("LIBRARY", data.optString("miniGoal", "—"), "books")
      this is ReadingWidget -> listOf("NOW READING", title, data.optString("progress"))
      else -> listOf("SHELFMIND  /  $streak day streak", title, data.optString("goal"))
    }
    views.setTextViewText(R.id.sm_label, lines[0])
    views.setTextViewText(R.id.sm_title, lines[1])
    views.setTextViewText(R.id.sm_detail, lines[2])
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      views.setOnClickPendingIntent(R.id.sm_root, PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE))
    }
    manager.updateAppWidget(ids, views)
  }

  companion object {
    fun sync(context: Context, value: String?) {
      context.getSharedPreferences("reader", 0).edit().putString("stats", value).apply()
      val manager = AppWidgetManager.getInstance(context) ?: return
      for (widget in listOf(PageWidget(), GoalWidget(), StreakWidget(), ReadingWidget(), LibraryWidget())) {
        val ids = manager.getAppWidgetIds(ComponentName(context, widget.javaClass))
        if (ids.isNotEmpty()) widget.onUpdate(context, manager, ids)
      }
    }
  }
}
