package com.nicolexan.noraebang;

import android.content.Context;
import android.net.wifi.WifiManager;
import android.os.PowerManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Keeps the phone (and Wi-Fi) awake while music is playing, so it doesn't doze off between songs
 * with the screen locked: once a song ends nothing is producing sound, and the next one still has
 * to load. The web app calls setActive(true) when playback starts and false when it's paused.
 */
@CapacitorPlugin(name = "Playback")
public class PlaybackPlugin extends Plugin {

    // Safety net in case "paused" never arrives; renewed every time playback starts.
    private static final long MAX_HOLD_MS = 4L * 60 * 60 * 1000;

    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;

    @PluginMethod
    public void setActive(PluginCall call) {
        if (Boolean.TRUE.equals(call.getBoolean("active", false))) acquire();
        else release();
        call.resolve();
    }

    @SuppressWarnings("deprecation") // WIFI_MODE_FULL_HIGH_PERF: still what media players use
    private void acquire() {
        Context ctx = getContext().getApplicationContext();
        if (wakeLock == null) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "noraebang:playback");
            wakeLock.setReferenceCounted(false);
        }
        wakeLock.acquire(MAX_HOLD_MS);

        if (wifiLock == null) {
            WifiManager wm = (WifiManager) ctx.getSystemService(Context.WIFI_SERVICE);
            if (wm != null) {
                wifiLock = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "noraebang:playback");
                wifiLock.setReferenceCounted(false);
            }
        }
        if (wifiLock != null && !wifiLock.isHeld()) wifiLock.acquire();
    }

    private void release() {
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
    }

    @Override
    protected void handleOnDestroy() {
        release();
        super.handleOnDestroy();
    }
}
