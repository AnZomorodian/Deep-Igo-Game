# GitHub Actions Workflow Setup

This repository includes a GitHub Actions workflow that automatically builds and pushes Docker images to Docker Hub.

## Prerequisites

Before the workflow can run successfully, you need to configure the following secrets in your GitHub repository:

### Required Secrets

1. **DOCKERHUB_USERNAME** - Your Docker Hub username
2. **DOCKERHUB_TOKEN** - Your Docker Hub access token (not your password!)

## Setting Up Docker Hub Secrets

### Step 1: Create a Docker Hub Access Token

1. Log in to [Docker Hub](https://hub.docker.com/)
2. Click on your username in the top right corner
3. Select **Account Settings**
4. Go to **Security** tab
5. Click **New Access Token**
6. Give it a description (e.g., "GitHub Actions")
7. Set permissions to **Read, Write, Delete**
8. Click **Generate**
9. **Copy the token immediately** (you won't be able to see it again!)

### Step 2: Add Secrets to GitHub Repository

1. Go to your GitHub repository
2. Click on **Settings** tab
3. In the left sidebar, click **Secrets and variables** → **Actions**
4. Click **New repository secret**
5. Add the following secrets:
   - Name: `DOCKERHUB_USERNAME`
     Value: Your Docker Hub username
   - Name: `DOCKERHUB_TOKEN`
     Value: The access token you generated in Step 1

## Workflow Triggers

The workflow runs automatically on:

- **Push to main/master branch** - Builds and pushes with `latest` tag
- **Push tags** (e.g., `v1.0.0`) - Builds and pushes with version tags
- **Pull requests** - Builds only (doesn't push)
- **Manual trigger** - Can be triggered manually from Actions tab

## Docker Image Tags

The workflow creates multiple tags for each build:

- `latest` - Latest build from main/master branch
- `main` or `master` - Branch name
- `v1.0.0`, `v1.0`, `v1` - Semantic version tags (when pushing tags)
- `main-abc1234` - Branch name with commit SHA
- `pr-123` - Pull request number (for PRs)

## Usage Examples

### Trigger on Push to Main

```bash
git add .
git commit -m "Update application"
git push origin main
```

### Trigger with Version Tag

```bash
git tag v1.0.0
git push origin v1.0.0
```

### Manual Trigger

1. Go to your repository on GitHub
2. Click **Actions** tab
3. Select **Build and Push Docker Image** workflow
4. Click **Run workflow** button
5. Select branch and click **Run workflow**

## Pulling the Built Image

Once the workflow completes, you can pull your image:

```bash
# Pull latest
docker pull <your-dockerhub-username>/deep-igo-game:latest

# Pull specific version
docker pull <your-dockerhub-username>/deep-igo-game:v1.0.0

# Pull specific branch
docker pull <your-dockerhub-username>/deep-igo-game:main
```

## Multi-Platform Support

The workflow builds images for multiple platforms:
- `linux/amd64` (x86_64)
- `linux/arm64` (ARM64/Apple Silicon)

This ensures the image works on various architectures including:
- Standard x86 servers
- ARM-based servers
- Apple Silicon Macs (M1/M2/M3)
- Raspberry Pi 4/5

## Workflow Features

- ✅ Multi-platform builds (amd64, arm64)
- ✅ Docker layer caching for faster builds
- ✅ Automatic semantic versioning
- ✅ Build on pull requests (without pushing)
- ✅ Manual workflow dispatch
- ✅ Metadata extraction for proper tagging

## Troubleshooting

### Workflow fails with "unauthorized" error
- Check that `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets are set correctly
- Verify the access token has write permissions
- Make sure the token hasn't expired

### Image not found on Docker Hub
- Ensure the workflow completed successfully (check Actions tab)
- Verify you're using the correct image name: `<username>/deep-igo-game`
- Check that the push step ran (it won't run for pull requests)

### Build fails
- Check the workflow logs in the Actions tab
- Ensure the Dockerfile is valid
- Verify all dependencies are available

## Customization

### Change Image Name

Edit `.github/workflows/build.yml` and modify the `DOCKER_IMAGE` environment variable:

```yaml
env:
  DOCKER_IMAGE: ${{ secrets.DOCKERHUB_USERNAME }}/your-custom-name
```

### Change Trigger Branches

Modify the `on.push.branches` section:

```yaml
on:
  push:
    branches:
      - main
      - develop
      - production
```

### Add More Platforms

Edit the `platforms` in the build step:

```yaml
platforms: linux/amd64,linux/arm64,linux/arm/v7
```
