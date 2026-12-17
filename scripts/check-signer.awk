# apksigner switched from numbered to scheme-specific signer labels.
# Require every reported signer to match, even across signature schemes.
/ certificate SHA-256 digest:/ {
    if ($0 !~ /^(Signer #[0-9]+|V[1-4]([.][0-9]+)? Signer:) certificate SHA-256 digest: [[:xdigit:]]+$/ || length($NF) != 64) {
        print "Unrecognized apksigner certificate format" > "/dev/stderr"
        failed = 1
    } else if (tolower($NF) != expected) {
        print "Unexpected signing certificate: got " $NF ", expected " expected > "/dev/stderr"
        failed = 1
    }
    seen = 1
}
END {
    if (!seen) print "No signer SHA-256 found in apksigner output" > "/dev/stderr"
    if (!seen || failed) exit 1
}
