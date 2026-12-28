---
title: Refactoring a Large Project (CI Pipeline)
published: 2022-03-22
description: "Migrating from Makefile to a simple build script"
image: ""
tags: ["gitlab", "CI", "makefile"]
category: "Tech"
draft: false
---

## Contents

## Background

Before the frontend and backend were split into separate repositories, both lived in the same repo and were built by a single script maintained by the backend team.

After the frontend repo was separated from the backend repo, the backend team stopped looking after this part. Whenever something broke, we had to debug and fix it ourselves—the legacy debt was a massive headache.

The original build script was over 1,000 lines long and written in `makefile`, which nobody on the frontend team could understand.

> The CI was painfully slow—a single run took at least 30 minutes.

![Old CI runtime](old_ci.en.png)

> The existing CI pipeline also had way too many steps.

![Old CI process](process.en.png)

## Root Cause Analysis

After painfully learning `makefile`, I found that the slowness came from two main issues:

- The build script installed software on the fly—every CI run had to reinstall `node`, `git`, `yarn`, and other tools.
- CI jobs ran inside a `shell runner` instead of a `docker runner`.

> How to break the deadlock

1. Which steps are actually necessary for a frontend build? ===> Building and uploading artifacts.
2. Can we skip installing software inside the build script? ===> Move the environment setup into a Docker image.
3. Readability is terrible—how do we fix it? ===> Refactor and provide complete documentation.

## Docker Basics

### What is Docker?

The Docker daemon (`dockerd`) is the Docker server. Its main responsibility is managing images, containers, networks, and more.

The Docker client (`docker`) is the Docker CLI frontend. Most users interact with Docker through it, and it communicates with `dockerd`.

Docker registries are similar to Git, offering operations like `pull`, `push`, `commit`, and `tag`. They primarily handle versioning and distribution of Docker images.

Images are read-only templates, similar to VM images (e.g., Windows 7 + IE8; Windows 7 + IE10).

Containers are runnable instances of images.

### What is GitLab Runner?

Runner is the official execution agent for GitLab CI/CD workflows.
![gitlab_runner](gitlab_runner.png)

### Differences Between Executors

![executor](executor.png)

## Refactoring

### Build a Docker Image for the Frontend Environment

We installed all required tools into a Docker image, defined it in a Dockerfile, and pushed it to our company's Docker Harbor registry.

![Docker Harbor registry](docker_harbor.en.png)

### Register a Docker GitLab Runner for the Project

### Migrate 1,000+ Lines of Makefile to a Node Script

![CI YAML configuration](yaml.png)

## Results

Average CI pipeline duration dropped by 90%.

![New CI runtime](new_ci.en.png)
