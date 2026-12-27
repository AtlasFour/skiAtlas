package io.github.atlasfour.skiatlas;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.location.altitude.AltitudeConverter;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/** Registra GPS e barometro su file anche a schermo spento; la notifica fissa è ciò che lo permette. */
public class RegistratoreService extends Service implements LocationListener, SensorEventListener {

    static final String ID = "id";
    private static final String CANALE = "registrazione";
    private static final long MASSIMO = 14 * 3600_000L; // se ci si dimentica di terminare

    // Un punto ogni 3 secondi basta per discese e piste; ogni secondo solo mentre si guarda l'app.
    private static final long IN_TASCA = 3000, IN_VISTA = 1000;
    private static boolean inVista;
    private static RegistratoreService istanza;

    static volatile String attivo; // id della giornata in corso, null se ferma
    static volatile String errore;

    private HandlerThread filo;
    private Handler lavoro;
    private FileOutputStream uscita;
    private PowerManager.WakeLock sveglia;
    private float pressione;
    private long tPressione;
    private Object convertitore;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String id = intent == null ? null : intent.getStringExtra(ID);
        try {
            int tipo = Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0;
            ServiceCompat.startForeground(this, 1, notifica(), tipo);
            if (attivo == null) avvia(id);
        } catch (Exception e) {
            errore = String.valueOf(e.getMessage());
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @SuppressLint("MissingPermission") // controllato dal plugin prima di avviare
    private void avvia(String id) throws IOException {
        uscita = new FileOutputStream(Archivio.file(this, id), true);
        filo = new HandlerThread("registratore");
        filo.start();
        lavoro = new Handler(filo.getLooper());
        if (Build.VERSION.SDK_INT >= 34) convertitore = new AltitudeConverter();

        // Senza questo, a schermo spento il processore dorme e il barometro si ferma.
        sveglia = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "skiatlas:registrazione");
        sveglia.acquire(MASSIMO);

        SensorManager sm = getSystemService(SensorManager.class);
        Sensor barometro = sm.getDefaultSensor(Sensor.TYPE_PRESSURE);
        if (barometro != null) sm.registerListener(this, barometro, 1_000_000, lavoro);
        istanza = this;
        ascolta();
        lavoro.postDelayed(this::stopSelf, MASSIMO);
        errore = null;
        attivo = id;
    }

    /** Lo chiama l'app quando compare o sparisce dallo schermo (sempre dal filo principale). */
    static void vista(boolean si) {
        inVista = si;
        if (istanza != null) istanza.ascolta();
    }

    // Una nuova richiesta con lo stesso ascoltatore sostituisce la precedente.
    @SuppressLint("MissingPermission")
    private void ascolta() {
        try {
            getSystemService(LocationManager.class).requestLocationUpdates(LocationManager.GPS_PROVIDER, inVista ? IN_VISTA : IN_TASCA, 0, this, filo.getLooper());
        } catch (SecurityException e) {
            errore = "Permesso di posizione tolto: riattivalo nelle impostazioni di skiAtlas.";
        }
    }

    @Override
    public void onLocationChanged(Location l) {
        boolean mare = false;
        double quota = l.getAltitude();
        if (Build.VERSION.SDK_INT >= 34 && l.hasAltitude()) {
            try {
                if (!l.hasMslAltitude()) ((AltitudeConverter) convertitore).addMslAltitudeToLocation(this, l);
                quota = l.getMslAltitudeMeters();
                mare = true;
            } catch (IOException | IllegalArgumentException e) {
                // resta la quota sull'ellissoide: la corregge l'interfaccia
            }
        }
        String riga = String.format(Locale.ROOT, "%d,%.6f,%.6f,%s,%.1f,%s,%s,%d\n", l.getTime(), l.getLatitude(), l.getLongitude(),
            l.hasAltitude() ? String.format(Locale.ROOT, "%.1f", quota) : "", l.hasAccuracy() ? l.getAccuracy() : 999f,
            l.hasSpeed() ? String.format(Locale.ROOT, "%.2f", l.getSpeed()) : "",
            pressione > 0 ? String.format(Locale.ROOT, "%.1f", SensorManager.getAltitude(SensorManager.PRESSURE_STANDARD_ATMOSPHERE, pressione)) : "", mare ? 1 : 0);
        try {
            uscita.write(riga.getBytes(StandardCharsets.US_ASCII));
        } catch (IOException e) {
            errore = "Memoria del telefono piena?";
        }
    }

    // Su Android 10 e precedenti mancano le versioni predefinite di questi metodi.
    @Override
    public void onProviderEnabled(String p) {}

    @Override
    public void onProviderDisabled(String p) {}

    @Override
    public void onStatusChanged(String p, int s, Bundle b) {}

    @Override
    public void onSensorChanged(SensorEvent e) {
        // Media mobile di circa un secondo: smorza le raffiche di vento e gli sbalzi delle tasche.
        float dt = (e.timestamp - tPressione) / 1e9f;
        tPressione = e.timestamp;
        pressione = pressione == 0 ? e.values[0] : pressione + (1 - (float) Math.exp(-dt)) * (e.values[0] - pressione);
    }

    @Override
    public void onAccuracyChanged(Sensor s, int a) {}

    private Notification notifica() {
        getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CANALE, "Registrazione della giornata", NotificationManager.IMPORTANCE_LOW));
        Intent apri = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return new NotificationCompat.Builder(this, CANALE)
            .setSmallIcon(R.drawable.ic_notifica)
            .setContentTitle("skiAtlas sta registrando")
            .setContentText("Tocca per vedere velocità, quota e discese")
            .setContentIntent(PendingIntent.getActivity(this, 0, apri, PendingIntent.FLAG_IMMUTABLE))
            .setOngoing(true)
            .setUsesChronometer(true)
            .setCategory(NotificationCompat.CATEGORY_WORKOUT)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build();
    }

    @Override
    public void onDestroy() {
        attivo = null;
        istanza = null;
        getSystemService(LocationManager.class).removeUpdates(this);
        ((SensorManager) getSystemService(Context.SENSOR_SERVICE)).unregisterListener(this);
        if (sveglia != null && sveglia.isHeld()) sveglia.release();
        if (lavoro != null) {
            // Si chiude dopo l'ultima scrittura in coda.
            lavoro.removeCallbacksAndMessages(null);
            lavoro.post(() -> {
                try {
                    uscita.close();
                } catch (IOException ignored) {}
            });
            filo.quitSafely();
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }
}
