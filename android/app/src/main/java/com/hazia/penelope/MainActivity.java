package com.hazia.penelope;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExportImportPlugin.class);
        registerPlugin(PowerPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
