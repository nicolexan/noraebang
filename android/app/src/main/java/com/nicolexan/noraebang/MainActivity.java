package com.nicolexan.noraebang;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PlaybackPlugin.class); // our own plugin (wake/Wi-Fi lock while playing)
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // The web page (and its <audio>) runs in a separate WebView renderer process, which by
        // default drops to low priority as soon as the app is off screen, so Android freezes or
        // kills it and the music stops. Keep it at the app's own priority instead: while music
        // plays the app runs a media foreground service, so the renderer stays alive too.
        WebView webView = getBridge().getWebView();
        webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
    }
}
