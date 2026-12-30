package com.nist.app

import android.app.PendingIntent
import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/** Quick Settings tile: one tap opens nist's voice-entry recording flow. */
class VoiceTileService : TileService() {
  override fun onStartListening() {
    super.onStartListening()
    qsTile?.apply {
      label = getString(R.string.voice_entry_label)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        subtitle = getString(R.string.voice_entry_tile_subtitle)
      }
      icon = Icon.createWithResource(this@VoiceTileService, R.drawable.ic_voice_mic)
      state = Tile.STATE_INACTIVE
      updateTile()
    }
  }

  override fun onClick() {
    super.onClick()
    val intent = VoiceEntryIntents.create(this)
    if (Build.VERSION.SDK_INT >= 34) {
      val pendingIntent = PendingIntent.getActivity(
        this,
        1,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
      startActivityAndCollapse(pendingIntent)
    } else {
      @Suppress("DEPRECATION")
      startActivityAndCollapse(intent)
    }
  }
}
