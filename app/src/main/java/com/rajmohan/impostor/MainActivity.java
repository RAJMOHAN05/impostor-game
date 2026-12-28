package com.rajmohan.impostor;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Shows the game, which lives in the assets folder, on the full screen. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        int night = getColor(R.color.night);

        web = new WebView(this);
        web.setBackgroundColor(night);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // names, categories and played words stay on the phone
        s.setTextZoom(100);

        web.setWebViewClient(new WebViewClient() {
            // Android may stop the page to free memory. Load it again instead of
            // crashing. Names and played words are saved; the game in progress starts over.
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (!isFinishing()) recreate();
                return true;
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(night);
        root.addView(web);
        setContentView(root);

        // Keep the game clear of the status bar, camera cutout, navigation bar and keyboard.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        web.pauseTimers(); // no train sounds while the app is in the background
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
    }

    @Override
    protected void onDestroy() {
        ((FrameLayout) web.getParent()).removeView(web);
        web.resumeTimers(); // shared by the whole app, so never leave them stopped
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onPhoneBack ? onPhoneBack() : 'close'", answer -> {
            if ("\"close\"".equals(answer)) finish();
            else if ("\"ask\"".equals(answer)) askToLeave();
        });
    }

    private void askToLeave() {
        new AlertDialog.Builder(this)
                .setTitle("Leave this game?")
                .setMessage("The points of this game will be lost.")
                .setPositiveButton("Leave", (dialog, button) -> web.reload())
                .setNegativeButton("Keep playing", null)
                .show();
    }
}
