package io.github.atlasfour.skiatlas;

import android.content.Context;
import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;

/** Un file di testo per giornata, una riga per punto: t,lat,lon,quota,precisione,velocità,quota barometrica,quota sul mare (1/0). */
final class Archivio {

    private static final int BLOCCO = 256 * 1024;

    static File file(Context c, String id) {
        if (id == null || !id.matches("\\d{1,16}")) throw new IllegalArgumentException("id non valido");
        File d = new File(c.getFilesDir(), "giornate");
        d.mkdirs();
        return new File(d, id + ".csv");
    }

    static final class Pezzo {
        String righe = "";
        long pos;
    }

    /** Legge da pos solo righe complete: l'ultima potrebbe essere ancora in scrittura. */
    static Pezzo leggi(File f, long pos) throws IOException {
        Pezzo p = new Pezzo();
        p.pos = pos;
        if (!f.exists()) return p;
        try (RandomAccessFile r = new RandomAccessFile(f, "r")) {
            int n = (int) Math.min(BLOCCO, r.length() - pos);
            if (n <= 0) return p;
            byte[] b = new byte[n];
            r.seek(pos);
            r.readFully(b);
            while (n > 0 && b[n - 1] != '\n') n--;
            p.righe = new String(b, 0, n, StandardCharsets.US_ASCII);
            p.pos = pos + n;
        }
        return p;
    }

    private Archivio() {}
}
