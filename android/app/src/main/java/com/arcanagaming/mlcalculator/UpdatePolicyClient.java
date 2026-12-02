package com.arcanagaming.mlcalculator;

import org.json.JSONException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

final class UpdatePolicyClient {
    private static final String POLICY_URL =
        "https://raw.githubusercontent.com/taewan192/MLCalculator/android-update-policy/android-update.json";
    private static final int MAX_POLICY_BYTES = 4096;

    private UpdatePolicyClient() {}

    static UpdatePolicy fetch() throws IOException, JSONException {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(POLICY_URL).openConnection();
        connection.setConnectTimeout(5000);
        connection.setReadTimeout(5000);
        connection.setInstanceFollowRedirects(false);
        connection.setUseCaches(false);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("Cache-Control", "no-cache");
        try {
            if (connection.getResponseCode() != HttpsURLConnection.HTTP_OK) {
                throw new IOException("Could not download version policy");
            }
            try (InputStream input = connection.getInputStream()) {
                ByteArrayOutputStream body = new ByteArrayOutputStream();
                byte[] buffer = new byte[1024];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (body.size() + count > MAX_POLICY_BYTES) throw new IOException("Version policy is too large");
                    body.write(buffer, 0, count);
                }
                return UpdatePolicy.parse(new String(body.toByteArray(), StandardCharsets.UTF_8));
            }
        } finally {
            connection.disconnect();
        }
    }
}
