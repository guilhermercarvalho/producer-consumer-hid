FROM mcr.microsoft.com/devcontainers/python:1-3.12-bullseye

ENV PYTHONUNBUFFERED=1

COPY api/requirements/prod.txt /tmp/pip-tmp/
COPY api/requirements/dev.txt /tmp/pip-tmp/requirements.txt
RUN pip3 --disable-pip-version-check --no-cache-dir install -r /tmp/pip-tmp/requirements.txt \
    && rm -rf /tmp/pip-tmp

RUN pip3 --disable-pip-version-check --no-cache-dir install setuptools wheel
