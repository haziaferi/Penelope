package com.hazia.penelope;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Battery-optimization exemption is what actually makes the daily reminder survive
 * OEM battery managers (Xiaomi, Samsung, OnePlus, Huawei and similar all kill scheduled
 * alarms for apps that aren't exempted, regardless of how correctly AlarmManager was used).
 *
 * The REQUEST_IGNORE_BATTERY_OPTIMIZATIONS permission was already declared in the manifest
 * but nothing ever exercised it — declaring it is inert on its own; it only does something
 * once an ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS intent is actually fired. That's what
 * this plugin does, plus a way to check current status so the UI can show it truthfully.
 */
@CapacitorPlugin(name = "Power")
public class PowerPlugin extends Plugin {

    @PluginMethod
    public void isIgnoringBatteryOptimizations(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            // Doze/App Standby didn't exist before Marshmallow — nothing to exempt from.
            ret.put("ignoring", true);
            call.resolve(ret);
            return;
        }
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        boolean ignoring = pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        ret.put("ignoring", ignoring);
        call.resolve(ret);
    }

    /**
     * SPEC:R37 the Fix for a refused notification permission. Android 13+ stops showing the
     * permission dialog after two refusals, so the only way back is this app's own
     * notification settings. Needs no permission of its own.
     */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        String pkg = getContext().getPackageName();
        Intent intent;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
        } else {
            intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.parse("package:" + pkg));
        }
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open notification settings: " + e.getMessage(), e);
        }
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            call.resolve();
            return;
        }
        Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
        intent.setData(Uri.parse("package:" + getContext().getPackageName()));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            // Some OEM ROMs strip this screen or redirect it; fall back to the general
            // battery-optimization list so the user can still find and grant it manually.
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                call.resolve();
            } catch (Exception e2) {
                call.reject("Could not open battery optimization settings: " + e2.getMessage(), e2);
            }
        }
    }
}
