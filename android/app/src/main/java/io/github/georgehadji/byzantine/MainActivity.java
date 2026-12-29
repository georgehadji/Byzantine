package io.github.georgehadji.byzantine;

import android.app.Activity;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.IOException;
import java.util.Map;

/** Shows the player that web/build.ts puts in assets/www. */
public class MainActivity extends Activity {
    /** Reserved by Android for app assets; modules and workers need an https origin. */
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final Map<String, String> TYPES = Map.of(
            "html", "text/html", "js", "text/javascript", "css", "text/css", "txt", "text/plain", "json", "application/json",
            "ttf", "font/ttf");

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // keeps the player's choices
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return asset(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true; // the player is one page
            }
        });
        FrameLayout frame = new FrameLayout(this);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            // Android 15 and later draw apps behind the system bars.
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        web.loadUrl(ORIGIN + "/web/index.html");
    }

    private WebResourceResponse asset(WebResourceRequest request) {
        String path = request.getUrl().getPath();
        if (request.getUrl().toString().startsWith(ORIGIN + "/") && path != null) {
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                if (type != null) return new WebResourceResponse(type, "utf-8", getAssets().open("www" + path));
            } catch (IOException missing) {
                // answered below
            }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), null);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
