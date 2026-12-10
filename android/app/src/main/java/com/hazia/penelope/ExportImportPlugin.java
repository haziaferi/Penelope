package com.hazia.penelope;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Fully local export/import via Android's Storage Access Framework — the user picks the
 * exact file location through the system's own document picker, so this plugin needs no
 * storage permission at all (that's the entire point of SAF over legacy storage
 * permissions), matches this app's zero-INTERNET-permission posture, and works
 * identically whether the destination is local storage, an SD card, or a synced cloud
 * folder the picker exposes as a document provider.
 *
 * Deliberately dumb: this plugin only ever moves an opaque JSON string in or out of a
 * user-chosen Uri. It has no idea what a "track" or "prompt" is — all of that shape and
 * validation lives in www/js/export-import.js, so the native surface here stays small
 * and easy to read in one sitting.
 */
@CapacitorPlugin(name = "ExportImport")
public class ExportImportPlugin extends Plugin {

    private static final int MAX_BACKUP_CHARS = 10 * 1024 * 1024;

    @PluginMethod
    public void exportData(PluginCall call) {
        String json = call.getString("json");
        String suggestedName = call.getString("suggestedName", "penelope-backup.json");
        if (json == null) {
            call.reject("Missing \"json\" argument");
            return;
        }
        call.setKeepAlive(true); // survives the trip out to the system picker and back

        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, suggestedName);
        startActivityForResult(call, intent, "exportResult");
    }

    @ActivityCallback
    private void exportResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Uri uri = result.getData().getData();
        if (uri == null) {
            call.reject("No file location was returned by the picker");
            return;
        }

        String json = call.getString("json");
        try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (out == null) {
                call.reject("Could not open the chosen location for writing");
                return;
            }
            out.write(json.getBytes(StandardCharsets.UTF_8));
            out.flush();
        } catch (Exception e) {
            call.reject("Could not write the backup file: " + e.getMessage(), e);
            return;
        }

        JSObject ret = new JSObject();
        ret.put("cancelled", false);
        ret.put("uri", uri.toString());
        call.resolve(ret);
    }

    @PluginMethod
    public void importData(PluginCall call) {
        call.setKeepAlive(true);

        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        // Some file managers tag exported .json files as text/plain rather than
        // application/json — accept either via EXTRA_MIME_TYPES rather than risk the
        // picker hiding the very file the user is looking for.
        intent.setType("*/*");
        intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain"});
        startActivityForResult(call, intent, "importResult");
    }

    @ActivityCallback
    private void importResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject ret = new JSObject();
            ret.put("cancelled", true);
            call.resolve(ret);
            return;
        }

        Uri uri = result.getData().getData();
        if (uri == null) {
            call.reject("No file was returned by the picker");
            return;
        }

        StringBuilder sb = new StringBuilder();
        try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
            if (in == null) {
                call.reject("Could not open the chosen file for reading");
                return;
            }
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                char[] buffer = new char[8192];
                int read;
                while ((read = reader.read(buffer)) != -1) {
                    sb.append(buffer, 0, read);
                    // SPEC:R40 same limit as MAX_BACKUP_CHARS in export-import.js.
                    if (sb.length() > MAX_BACKUP_CHARS) {
                        call.reject("The chosen file is too large to be a backup");
                        return;
                    }
                }
            }
        } catch (Exception e) {
            call.reject("Could not read the chosen file: " + e.getMessage(), e);
            return;
        }

        JSObject ret = new JSObject();
        ret.put("cancelled", false);
        ret.put("json", sb.toString());
        call.resolve(ret);
    }
}
