# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Add any project specific keep options here:

# tinyasr voice entry: JNI symbols are bound by class/method name
-keep class com.nist.app.TinyAsrModule { *; }
-keep class com.nist.app.TinyAsrPackage { *; }
-keepclassmembers class com.nist.app.TinyAsrModule {
    native <methods>;
}
