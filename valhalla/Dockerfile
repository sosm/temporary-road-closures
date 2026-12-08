FROM ghcr.io/valhalla/valhalla-scripted:3.9.3

USER root
RUN apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      osmium-tool python3-venv util-linux && \
    python3 -m venv /opt/osm-tools && \
    /opt/osm-tools/bin/pip install --no-cache-dir osmium==4.3.2 && \
    rm -rf /var/lib/apt/lists/*

COPY valhalla/build.sh /usr/local/bin/build-release
ENTRYPOINT ["bash", "/usr/local/bin/build-release"]
