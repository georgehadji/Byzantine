package io.github.georgehadji.byzantine;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.view.WindowManager;

/** While something sounds, the screen stays on and other players give way. */
final class SoundFocus {
    private final Activity activity;
    /** Told when a call, another player or pulled out headphones should pause the melody. */
    private final Runnable interrupt;
    private final AudioManager audio;
    private final AudioFocusRequest focus;
    private boolean held;
    /** Without headphones the sound would suddenly come out loud. */
    private final BroadcastReceiver unplugged = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            interrupt.run();
        }
    };

    SoundFocus(Activity activity, Runnable interrupt) {
        this.activity = activity;
        this.interrupt = interrupt;
        audio = activity.getSystemService(AudioManager.class);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                .setOnAudioFocusChangeListener(change -> {
                    // For a short notice Android itself lowers the sound.
                    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) interrupt.run();
                })
                .build();
    }

    void hold(boolean on) {
        if (on == held) return;
        held = on;
        if (on) {
            activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            activity.registerReceiver(unplugged, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));
            if (audio.requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) interrupt.run(); // during a call
        } else {
            activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            activity.unregisterReceiver(unplugged);
            audio.abandonAudioFocusRequest(focus);
        }
    }
}
