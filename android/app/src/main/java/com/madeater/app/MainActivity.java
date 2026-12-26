package com.madeater.app;

import android.Manifest;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int NOTIF_PERMISSION_CODE = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);

        // Capacitor SystemBars only applies native padding fallback on Android 15+
        // when Chromium WebView lacks the safe-area-inset fix (< 140). Apply
        // native insets on older Android + WebView combinations so content never
        // overlaps system bars while still enabling edge-to-edge everywhere.
        if (Build.VERSION.SDK_INT < 35 && !hasModernWebView()) {
            View content = findViewById(android.R.id.content);
            if (content != null) {
                ViewCompat.setOnApplyWindowInsetsListener(content, (view, windowInsets) -> {
                    Insets bars = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                    );
                    Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                    boolean imeVisible = windowInsets.isVisible(WindowInsetsCompat.Type.ime());
                    view.setPadding(
                        bars.left,
                        bars.top,
                        bars.right,
                        imeVisible ? Math.max(bars.bottom, ime.bottom) : bars.bottom
                    );
                    return WindowInsetsCompat.CONSUMED;
                });
                ViewCompat.requestApplyInsets(content);
            }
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

