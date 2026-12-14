package com.mytradecard.app;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Back button and back swipe: ask the page to go one screen back
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge().getWebView();
                web.evaluateJavascript("!!(window.tjBack && window.tjBack())", handled -> {
                    // nothing left to go back to: keep the app open in the background
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });
    }
}
