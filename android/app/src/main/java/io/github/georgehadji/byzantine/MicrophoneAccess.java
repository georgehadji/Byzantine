package io.github.georgehadji.byzantine;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.webkit.PermissionRequest;
import java.util.List;

/** Lets the page hear the user, if the user allows it. Nothing else the page could ask for is given. */
final class MicrophoneAccess {
    private final Activity activity;
    private final int request;
    /** Waits for the user to decide. */
    private PermissionRequest waiting;

    /** The activity passes the result of this request on to `answer`. */
    MicrophoneAccess(Activity activity, int request) {
        this.activity = activity;
        this.request = request;
    }

    void ask(PermissionRequest page) {
        if (!List.of(page.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) {
            page.deny();
            return;
        }
        waiting = page;
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) answer(true);
        else activity.requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, request);
    }

    void answer(boolean allowed) {
        if (waiting == null) return;
        if (allowed) waiting.grant(new String[] {PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else waiting.deny();
        waiting = null;
    }
}
