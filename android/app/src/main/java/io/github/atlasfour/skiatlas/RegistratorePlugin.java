package io.github.atlasfour.skiatlas;

import android.Manifest;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(
    name = "Registratore",
    permissions = {
        @Permission(alias = "posizione", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
        @Permission(alias = "notifiche", strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class RegistratorePlugin extends Plugin {

    @Override
    protected void handleOnStart() {
        RegistratoreService.vista(true);
    }

    @Override
    protected void handleOnStop() {
        RegistratoreService.vista(false);
    }

    @PluginMethod
    public void avvia(PluginCall call) {
        if (getPermissionState("posizione") != PermissionState.GRANTED) {
            requestPermissionForAlias("posizione", call, "dopoPosizione");
        } else dopoPosizione(call);
    }

    @PermissionCallback
    private void dopoPosizione(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            call.reject("Serve la posizione precisa: consentila nelle impostazioni di skiAtlas.");
        } else if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifiche") == PermissionState.PROMPT) {
            requestPermissionForAlias("notifiche", call, "parti");
        } else parti(call);
    }

    // Se le notifiche sono negate si registra lo stesso: Android mostra comunque l'app tra quelle attive.
    @PermissionCallback
    private void parti(PluginCall call) {
        LocationManager lm = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        if (!lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
            getActivity().startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS));
            call.reject("La posizione del telefono è spenta: accendila e riprova.");
            return;
        }
        try {
            String id = call.getString("id");
            Archivio.file(getContext(), id);
            RegistratoreService.errore = null;
            ContextCompat.startForegroundService(getContext(), new Intent(getContext(), RegistratoreService.class).putExtra(RegistratoreService.ID, id));
            call.resolve();
        } catch (Exception e) {
            call.reject("Non riesco ad avviare la registrazione: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stato(PluginCall call) {
        JSObject r = new JSObject();
        r.put("attivo", RegistratoreService.attivo);
        call.resolve(r);
    }

    @PluginMethod
    public void versione(PluginCall call) {
        try {
            JSObject r = new JSObject();
            r.put("codice", PackageInfoCompat.getLongVersionCode(getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0)));
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void leggi(PluginCall call) {
        try {
            Archivio.Pezzo p = Archivio.leggi(Archivio.file(getContext(), call.getString("id")), call.getDouble("pos", 0.0).longValue());
            JSObject r = new JSObject();
            r.put("righe", p.righe);
            r.put("pos", p.pos);
            r.put("errore", RegistratoreService.errore);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void ferma(PluginCall call) {
        getContext().stopService(new Intent(getContext(), RegistratoreService.class));
        call.resolve();
    }

    @PluginMethod
    public void elimina(PluginCall call) {
        try {
            Archivio.file(getContext(), call.getString("id")).delete();
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** La WebView non sa scaricare file: il GPX si passa alle altre app (Drive, Strava, WhatsApp...). */
    @PluginMethod
    public void condividi(PluginCall call) {
        File f = new File(getContext().getCacheDir(), new File(call.getString("nome", "skiatlas.gpx")).getName());
        try (FileOutputStream o = new FileOutputStream(f)) {
            o.write(call.getString("testo", "").getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            call.reject("Non riesco a creare il file.");
            return;
        }
        Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
        Intent i = new Intent(Intent.ACTION_SEND).setType("application/gpx+xml").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri("", u));
        getActivity().startActivity(Intent.createChooser(i, "Esporta la giornata"));
        call.resolve();
    }
}
