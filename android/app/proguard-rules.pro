# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Keep JavaScript interface methods for Capacitor / WebView bridge
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Flatten obfuscated package hierarchy to maximize R8 DEX optimization
-repackageclasses

# Preserve line numbers for Play Console crash deobfuscation while obfuscating file names
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
