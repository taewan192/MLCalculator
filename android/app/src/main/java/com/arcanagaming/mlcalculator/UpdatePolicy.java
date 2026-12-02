package com.arcanagaming.mlcalculator;

import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

final class UpdatePolicy {
    enum Decision { CURRENT, AVAILABLE, REQUIRED }

    private final long latest;
    private final long minimum;

    UpdatePolicy(long latest, long minimum) {
        if (minimum < 1 || minimum > latest || latest > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Invalid version policy");
        }
        this.latest = latest;
        this.minimum = minimum;
    }

    static UpdatePolicy parse(String body) throws JSONException {
        JSONTokener input = new JSONTokener(body);
        Object value = input.nextValue();
        if (!(value instanceof JSONObject) || input.nextClean() != 0) {
            throw new JSONException("Expected one version policy object");
        }
        JSONObject policy = (JSONObject) value;
        return new UpdatePolicy(readCode(policy, "latestVersionCode"), readCode(policy, "minimumVersionCode"));
    }

    Decision forVersion(long installed) {
        if (installed < minimum) return Decision.REQUIRED;
        if (installed < latest) return Decision.AVAILABLE;
        return Decision.CURRENT;
    }

    long latest() {
        return latest;
    }

    private static long readCode(JSONObject policy, String name) throws JSONException {
        Object code = policy.get(name);
        if (!(code instanceof Integer || code instanceof Long)) {
            throw new JSONException("Expected integer " + name);
        }
        return ((Number) code).longValue();
    }
}
