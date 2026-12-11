package com.hazia.penelope;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExportImportPlugin.class);
        registerPlugin(PowerPlugin.class);
        super.onCreate(savedInstanceState);
        // SPEC:R35 the app's own text size is the only one: without this, Android's system
        // font size multiplies it (200% x 200% gave about 400%).
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
