package io.github.georgehadji.byzantine;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.WindowInsets;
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

    private static final int PHOTO = 1;

    private WebView web;
    /** Waits for the photo that the page asked for. */
    private ValueCallback<Uri[]> waiting;
    /** Where the camera app puts a new photo: in the user's gallery. */
    private Uri taken;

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
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (waiting != null) waiting.onReceiveValue(null);
                waiting = callback;
                choosePhoto();
                return true;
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
        web.destroy();
        super.onDestroy();
    }
}
