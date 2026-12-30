package io.github.georgehadji.byzantine;

import android.content.res.AssetManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.IOException;
import java.util.Map;

/** Answers the page's requests with the files that web/build.ts puts in assets/www, and with nothing else. */
final class Assets {
    /** Reserved by Android for app assets; modules and workers need an https origin. */
    static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final Map<String, String> TYPES = Map.of(
            "html", "text/html", "js", "text/javascript", "css", "text/css", "txt", "text/plain", "json", "application/json",
            "ttf", "font/ttf", "woff2", "font/woff2");

    private final AssetManager files;

    Assets(AssetManager files) {
        this.files = files;
    }

    WebResourceResponse answer(WebResourceRequest request) {
        String path = request.getUrl().getPath();
        if (request.getUrl().toString().startsWith(ORIGIN + "/") && path != null) {
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                if (type != null) return new WebResourceResponse(type, "utf-8", files.open("www" + path));
            } catch (IOException missing) {
                // answered below
            }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), null);
    }
}
