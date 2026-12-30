package com.nist.app

import android.content.Context
import android.content.Intent
import android.net.Uri

/** Shared deep link used by the home-screen widget, QS tile and app shortcut. */
object VoiceEntryIntents {
  fun create(context: Context): Intent =
    Intent(Intent.ACTION_VIEW, Uri.parse("nist://ai?voice=1")).apply {
      setPackage(context.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
}
