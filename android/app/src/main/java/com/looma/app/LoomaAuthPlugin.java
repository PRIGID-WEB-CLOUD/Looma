package com.looma.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "LoomaAuth")
public class LoomaAuthPlugin extends Plugin {

    private static final String CALLBACK_SCHEME = "com.looma.app";
    private static final String CALLBACK_HOST = "auth-callback";
    private String pendingCallbackUrl = null;

    @PluginMethod
    public void openAuthBrowser(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("A valid https:// authentication URL is required.");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity is not available.");
            return;
        }

        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.addCategory(Intent.CATEGORY_BROWSABLE);
            activity.startActivity(intent);
            call.resolve();
        } catch (Exception ex) {
            call.reject("Unable to launch browser for sign-in.", ex);
        }
    }

    @PluginMethod
    public void getPendingCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("url", pendingCallbackUrl);
        pendingCallbackUrl = null;
        call.resolve(ret);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) {
            return;
        }

        Uri data = intent.getData();
        if (data == null) {
            return;
        }

        if (
            !CALLBACK_SCHEME.equalsIgnoreCase(data.getScheme()) ||
            !CALLBACK_HOST.equalsIgnoreCase(data.getHost())
        ) {
            return;
        }

        String callbackUrl = data.toString();
        JSObject ret = new JSObject();
        ret.put("url", callbackUrl);

        if (hasListeners("authCallback")) {
            pendingCallbackUrl = null;
            notifyListeners("authCallback", ret, false);
        } else {
            pendingCallbackUrl = callbackUrl;
            notifyListeners("authCallback", ret, true);
        }
    }
}
