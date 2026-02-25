package com.example.ambulance_app

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.android.RenderMode

class MainActivity : FlutterActivity() {
    // Use TextureView instead of SurfaceView to avoid repeated BLASTBufferQueue
    // acquireNextBufferLocked spam on some Android devices.
    override fun getRenderMode(): RenderMode = RenderMode.texture
}
