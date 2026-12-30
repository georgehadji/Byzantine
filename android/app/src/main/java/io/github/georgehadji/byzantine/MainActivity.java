package io.github.georgehadji.byzantine;

import android.Manifest;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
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

    private static final int PHOTO = 1, MICROPHONE = 2;

    private WebView web;
    /** Shows its colour behind the phone's own bars. */
    private FrameLayout frame;
    private Updater updater;
    /** Waits for the photo that the page asked for. */
    private ValueCallback<Uri[]> waiting;
    /** Waits for the user to allow the microphone. */
    private PermissionRequest listening;
    /** Where the camera app puts a new photo: in the user's gallery. */
    private Uri taken;

    private AudioManager audio;
    private AudioFocusRequest focus;
    private boolean sounding;
    /** Without headphones the sound would suddenly come out loud. */
    private final BroadcastReceiver unplugged = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            interrupt();
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        audio = getSystemService(AudioManager.class);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                .setOnAudioFocusChangeListener(change -> {
                    // For a short notice Android itself lowers the sound.
                    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) interrupt();
                })
                .build();
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.page)); // no white flash in the dark theme
        web.addJavascriptInterface(new Phone(), "phone"); // only the app's own page is ever loaded; see asset()
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // keeps the player's choices
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return asset(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !request.getUrl().toString().startsWith(ORIGIN + "/web/"); // the player is one page, which may load itself anew
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (waiting != null) waiting.onReceiveValue(null);
                waiting = callback;
                choosePhoto();
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (!java.util.List.of(request.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
                    request.deny();
                    return;
                }
                listening = request;
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) answerListening(true);
                else requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, MICROPHONE);
            }
        });
        updater = new Updater(this, news -> {
            if (!isDestroyed()) web.evaluateJavascript("dispatchEvent(new CustomEvent('update', {detail: " + news + "}))", null);
        });
        frame = new FrameLayout(this);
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

    /** What web/phone.ts asks for. */
    private final class Phone {
        @JavascriptInterface
        public void sounding(boolean on) {
            runOnUiThread(() -> setSounding(on));
        }

        @JavascriptInterface
        public void darken(boolean on) {
            runOnUiThread(() -> setDark(on));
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

    /** While something sounds, the screen stays on and other players give way. */
    private void setSounding(boolean on) {
        if (on == sounding) return;
        sounding = on;
        if (on) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            registerReceiver(unplugged, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));
            if (audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) interrupt(); // during a call
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            unregisterReceiver(unplugged);
            audio.abandonAudioFocusRequest(focus);
        }
    }

    /** Pauses the melody at its place. */
    private void interrupt() {
        web.evaluateJavascript("dispatchEvent(new Event('interrupted'))", null);
    }

    private void answerListening(boolean allowed) {
        if (listening == null) return;
        if (allowed) listening.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else listening.deny();
        listening = null;
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == MICROPHONE) answerListening(results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED);
    }

    /** Offers the pictures on the phone and the camera. Both belong to other apps, so no permission is needed. */
    private void choosePhoto() {
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
        Intent chooser = Intent.createChooser(pick, getString(R.string.choose_photo));
        ContentValues photo = new ContentValues();
        photo.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        try {
            taken = getContentResolver().insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), photo);
        } catch (RuntimeException full) {
            taken = null; // the pictures can still be chosen
        }
        if (taken != null) {
            Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, taken)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] {camera});
        }
        startActivityForResult(chooser, PHOTO);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PHOTO) return;
        Uri chosen = result != RESULT_OK ? null : data != null && data.getData() != null ? data.getData() : taken;
        // The empty place in the gallery goes when no photo was put there.
        if (taken != null && !taken.equals(chosen)) getContentResolver().delete(taken, null, null);
        taken = null;
        if (waiting != null) waiting.onReceiveValue(chosen == null ? null : new Uri[] {chosen});
        waiting = null;
    }

    /** From the reading screen back to the player, and only then out of the app. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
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
        setSounding(false);
        updater.close();
        web.destroy();
        super.onDestroy();
    }
}
