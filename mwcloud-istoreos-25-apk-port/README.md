# MWRT Cloud Control APK port

This directory is reserved for the MWRT Cloud Control package source used by the HINLINK OPC-H69K / iStoreOS 25.12 APK build.

## Source archive

Please upload the prepared source archive contents into this directory, preserving its internal directory structure. The expected archive is `mwcloud-istoreos-25-apk-port-source.zip`.

The package build is intended to produce these separate APKs:

- `mwcloud.apk`
- `luci-app-mwcloud.apk`
- `app-meta-mwcloud.apk`

The packages will be built as a separate test artifact. They will not be automatically included in or enabled by the H69K firmware image.

## Important

The source archive contains precompiled ARM64 components. Do not omit those files when uploading. Do not install or enable cloud control / FRP until the APKs have been tested and the cloud service has been independently reviewed.
