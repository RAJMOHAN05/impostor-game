package com.rajmohan.kaunimposter;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Shows the game, which lives in the assets folder, behind the status and navigation bars. */
public class MainActivity extends Activity {
    private WebView web;
    private int top, bottom;
    private boolean ready;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.paper));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(v -> !isTyping()); // holding a card must not select text
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // names, settings and played words stay on the phone
        s.setUseWideViewPort(true); // the page sets its own layout width
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                ready = true;
                sendInsets();
            }

            // The Instagram badge opens outside the game.
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!"https".equals(request.getUrl().getScheme())) return false;
                Intent open = new Intent(Intent.ACTION_VIEW, request.getUrl());
                if (!opens(new Intent(open).setPackage("com.instagram.android"))) opens(open);
                return true;
            }

            // Android may stop the page to free memory. Load it again instead of crashing.
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (!isFinishing()) recreate();
                return true;
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.paper));
        root.addView(web);
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
        } else {
            root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int keyboard = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout());
                keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom;
                top = bars.top;
                bottom = bars.bottom;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
                if (bottom > insets.getStableInsetBottom() + 100) keyboard = bottom;
            }
            v.setPadding(0, 0, 0, keyboard);
            if (keyboard > 0) bottom = 0;
            sendInsets();
            return insets;
        });
        web.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
            if (r - l != or - ol) sendInsets();
        });
        web.loadUrl("file:///android_asset/index.html");
    }

    /** False when the phone has no app for it. */
    private boolean opens(Intent intent) {
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException e) {
            return false;
        }
    }

    private boolean isTyping() {
        return web.getHitTestResult().getType() == WebView.HitTestResult.EDIT_TEXT_TYPE;
    }

    private void sendInsets() {
        if (ready && web.getWidth() > 0) {
            web.evaluateJavascript("setInsets(" + top + "," + bottom + "," + web.getWidth() + ")", null);
        }
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("hideNow()", null); // never leave a word on the screen
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onPhoneBack ? onPhoneBack() : 'close'", answer -> {
            if ("\"close\"".equals(answer)) finish();
        });
    }
}
