package io.github.georgehadji.byzantine;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.ValueCallback;

/** Gets a photo for the page, from the pictures on the phone or from the camera. */
final class PhotoChooser {
    private final Activity activity;
    private final int request;
    /** Waits for the photo that the page asked for. */
    private ValueCallback<Uri[]> waiting;
    /** Where the camera app puts a new photo: in the user's gallery. */
    private Uri taken;

    /** The activity passes the result of this request on to `chosen`. */
    PhotoChooser(Activity activity, int request) {
        this.activity = activity;
        this.request = request;
    }

    /** Offers the pictures on the phone and the camera. Both belong to other apps, so no permission is needed. */
    void choose(ValueCallback<Uri[]> callback) {
        if (waiting != null) waiting.onReceiveValue(null);
        waiting = callback;
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
        Intent chooser = Intent.createChooser(pick, activity.getString(R.string.choose_photo));
        ContentValues photo = new ContentValues();
        photo.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
        try {
            taken = activity.getContentResolver().insert(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), photo);
        } catch (RuntimeException full) {
            taken = null; // the pictures can still be chosen
        }
        if (taken != null) {
            Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, taken)
                    .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] {camera});
        }
        activity.startActivityForResult(chooser, request);
    }

    void chosen(int result, Intent data) {
        Uri photo = result != Activity.RESULT_OK ? null : data != null && data.getData() != null ? data.getData() : taken;
        // The empty place in the gallery goes when no photo was put there.
        if (taken != null && !taken.equals(photo)) activity.getContentResolver().delete(taken, null, null);
        taken = null;
        if (waiting != null) waiting.onReceiveValue(photo == null ? null : new Uri[] {photo});
        waiting = null;
    }
}
