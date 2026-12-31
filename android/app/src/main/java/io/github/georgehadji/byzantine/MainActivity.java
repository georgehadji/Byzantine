package io.github.georgehadji.byzantine;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Shows the player and connects it with the phone. What the phone does for it is in the other classes, one job each. */
public class MainActivity extends Activity {
    private static final int PHOTO = 1, MICROPHONE = 2;

    private WebView web;
    /** Shows its colour behind the phone's own bars. */
    private FrameLayout frame;
    private SoundFocus sound;
    private PhotoChooser photos;
    private MicrophoneAccess microphone;
    private Updater updater;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        Assets assets = new Assets(getAssets());
        sound = new SoundFocus(this, () -> tell("new Event('interrupted')")); // pauses the melody at its place
        photos = new PhotoChooser(this, PHOTO, state);
        microphone = new MicrophoneAccess(this, MICROPHONE);
        updater = new Updater(this, news -> {
            if (!isDestroyed()) tell("new CustomEvent('update', {detail: " + news + "})");
        });
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.page)); // no white flash in the dark theme
        web.addJavascriptInterface(new Phone(), "phone"); // only the app's own page is ever loaded; see Assets
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // keeps the player's choices
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse photo = request.getUrl().toString().equals(Assets.ORIGIN + "/photo") ? photos.giveLate() : null;
                return photo != null ? photo : assets.answer(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request.getUrl().toString().startsWith(Assets.ORIGIN + "/web/")) return false; // the player is one page, which may load itself anew
                if (request.hasGesture() && "https".equals(request.getUrl().getScheme())) openOutside(request.getUrl());
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                photos.choose(callback);
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                microphone.ask(request);
            }
        });
        frame = new FrameLayout(this);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            // Android 15 and later draw apps behind the system bars.
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); // the keyboard covers nothing
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        web.loadUrl(Assets.ORIGIN + "/web/index.html");
    }

    /** A link that the user tapped opens in the phone's browser, never in the app. */
    private void openOutside(Uri link) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, link));
        } catch (ActivityNotFoundException noBrowser) {
            // Nothing on this phone opens links.
        }
    }

    /** Sends the page an event. */
    private void tell(String event) {
        web.evaluateJavascript("dispatchEvent(" + event + ")", null);
    }

    /** What web/phone.ts asks for. */
    private final class Phone {
        @JavascriptInterface
        public void sounding(boolean on) {
            runOnUiThread(() -> sound.hold(on));
        }

        @JavascriptInterface
        public void darken(boolean on) {
            runOnUiThread(() -> setDark(on));
        }

        @JavascriptInterface
        public boolean night() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public boolean hasPhoto() {
            return photos.hasLate();
        }

        @JavascriptInterface
        public String version() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public void lookForUpdate() {
            updater.look();
        }

        @JavascriptInterface
        public void getUpdate() {
            updater.get();
        }
    }

    /** Gives the phone's bars the colours chosen in the app, which may differ from the phone's own. */
    @SuppressWarnings("deprecation")
    private void setDark(boolean on) {
        int page = getColor(on ? R.color.page_dark : R.color.page_light);
        frame.setBackgroundColor(page);
        web.setBackgroundColor(page);
        getWindow().setStatusBarColor(page); // for Android 14 and older
        getWindow().setNavigationBarColor(page);
        if (Build.VERSION.SDK_INT >= 30) {
            int dark = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(on ? 0 : dark, dark);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    on ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    /** When day turns to night the page changes its colours by itself; starting anew would stop the music and lose a photo being read. */
    @Override
    public void onConfigurationChanged(Configuration now) {
        super.onConfigurationChanged(now);
        tell("new Event('night')");
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        photos.keep(state);
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == MICROPHONE) microphone.answer(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PHOTO) photos.chosen(result, data);
    }

    /** From the reading screen back to the player, and only then out of the app. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        // The WebView passes over a screen that opened without a touch, as one for a late photo does. The page itself knows of it.
        else web.evaluateJavascript("history.state !== null && (history.back(), true)", went -> {
            if (!"true".equals(went)) super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        sound.hold(false);
        updater.close();
        web.destroy();
        super.onDestroy();
    }
}
