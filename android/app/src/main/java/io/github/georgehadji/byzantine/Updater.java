package io.github.georgehadji.byzantine;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Looks for a newer version of the app where GitHub keeps its releases, downloads it, and lets Android install it.
 * Android refuses a file that is not signed with the key of the installed app, so a false one cannot take its place.
 */
final class Updater {
    private static final int TIMEOUT_MS = 15_000;

    private final Activity activity;
    /** Told on the main thread, as the JSON of `UpdateState` in web/phone.ts. */
    private final Consumer<String> listener;
    /** One thing at a time. */
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private boolean downloaded;

    Updater(Activity activity, Consumer<String> listener) {
        this.activity = activity;
        this.listener = listener;
        work.execute(() -> file().delete()); // what an earlier update left behind
    }

    void look() {
        work.execute(() -> {
            HttpURLConnection connection = null;
            try {
                connection = open("version.json");
                ByteArrayOutputStream text = new ByteArrayOutputStream();
                copy(connection.getInputStream(), text, null);
                JSONObject newest = new JSONObject(text.toString("UTF-8"));
                if (newest.getInt("code") > BuildConfig.VERSION_CODE) {
                    tell("found", new JSONObject().put("name", newest.getString("name")).put("bytes", newest.getLong("bytes")));
                } else {
                    tell("newest", new JSONObject());
                }
            } catch (FileNotFoundException nothingReleased) {
                tell("newest", new JSONObject());
            } catch (IOException | JSONException e) {
                tell("failed", new JSONObject());
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }

    /** Downloads the newest version unless it is here already, and opens it. */
    void get() {
        work.execute(() -> {
            if (!downloaded || !file().exists()) { // Android may have emptied the cache since
                HttpURLConnection connection = null;
                try {
                    tellPercent(0);
                    connection = open(UpdateFile.NAME);
                    long all = connection.getContentLengthLong();
                    file().getParentFile().mkdirs();
                    try (OutputStream to = new FileOutputStream(file())) {
                        int[] told = {0};
                        copy(connection.getInputStream(), to, done -> {
                            int percent = all > 0 ? (int) (100 * done / all) : 0;
                            if (percent == told[0]) return;
                            told[0] = percent;
                            tellPercent(percent);
                        });
                    }
                    if (all > 0 && file().length() != all) throw new IOException("Cut short");
                    downloaded = true;
                } catch (IOException e) {
                    tell("failed", new JSONObject());
                    return;
                } finally {
                    if (connection != null) connection.disconnect();
                }
            }
            tell("ready", new JSONObject());
            activity.runOnUiThread(this::install);
        });
    }

    private File file() {
        return UpdateFile.in(activity);
    }

    /** Android asks the user, and the first time also whether this app may install others. */
    private void install() {
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateFile.ADDRESS, UpdateFile.TYPE)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        } catch (ActivityNotFoundException e) {
            tell("failed", new JSONObject());
        }
    }

    private static HttpURLConnection open(String name) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(BuildConfig.UPDATES + name).openConnection();
        connection.setConnectTimeout(TIMEOUT_MS);
        connection.setReadTimeout(TIMEOUT_MS);
        connection.setUseCaches(false);
        return connection;
    }

    private static void copy(InputStream from, OutputStream to, Consumer<Long> progress) throws IOException {
        byte[] part = new byte[64 * 1024];
        long done = 0;
        for (int size; (size = from.read(part)) > 0; ) {
            to.write(part, 0, size);
            done += size;
            if (progress != null) progress.accept(done);
        }
    }

    private void tellPercent(int percent) {
        try {
            tell("loading", new JSONObject().put("percent", percent));
        } catch (JSONException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private void tell(String is, JSONObject state) {
        try {
            state.put("is", is);
        } catch (JSONException impossible) {
            throw new IllegalStateException(impossible);
        }
        activity.runOnUiThread(() -> listener.accept(state.toString()));
    }

    void close() {
        work.shutdownNow();
    }
}
