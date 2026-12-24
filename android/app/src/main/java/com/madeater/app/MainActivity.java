package com.madeater.app;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.webkit.WebViewCompat;
import android.content.pm.PackageInfo;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int NOTIF_PERMISSION_CODE = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Android 15+ requires edge-to-edge. Capacitor SystemBars manages cutout,
        // navigation and IME insets. Older Android/WebView combinations keep the
        // legacy fitted viewport if the Chromium safe-area fix is unavailable.
        if (Build.VERSION.SDK_INT >= 35 || hasModernWebView()) {
            WindowCompat.enableEdgeToEdge(getWindow());
        }

        // Natively request POST_NOTIFICATIONS on Android 13+ (API 33+) on app launch
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIF_PERMISSION_CODE);
            }
        }
    }

    private boolean hasModernWebView() {
        try {
            PackageInfo webView = WebViewCompat.getCurrentWebViewPackage(this);
            if (webView == null || webView.versionName == null) return false;
            return Integer.parseInt(webView.versionName.split("\\.")[0]) >= 140;
        } catch (RuntimeException ignored) {
            return false;
        }
    }
}

