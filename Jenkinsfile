/*
 * Jenkins Pipeline Script
 *
 * Environment Variables:
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | Variable                | Type   | Description                                                                 |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | APP_NAME                | String |  The name of the application.                                               |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | TEAM                    | String |  The name of your team                                                      |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | TECHNOLOGY              | String |  The technology that you use. The spelling must be respected; otherwise, it |
 * |                         |        | will cause a build failure.List of technologies: PHP, Java and NodeJS       |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | PACKAGE_FILENAME        | String |  The package file name. Ex: package.json or composer.json. This variable is |
 * |                         |        | not necessary when using Java.                                              |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | SONAR_VERSION           | String |  The version of SonarQube what you use.The versions of Sonar that exist are |
 * |                         |        | v8 and v10                                                                  |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | PROJECT_KEY             | String |  The project key that you have configured in SonarQube Server               |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | OPENSHIFT_TEMPLATE_NAME | String |  This is the name of the template used for deployment on OpenShift.This     |
 * |                         |        | variable is not used when a file with a .json or .yaml extension is used.   |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | DEPLOYMENT_DIRECTORY    | String |  Specify your deployment file directory.                                    |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | DEV_BRANCHES            | String |  List the names of your dev branches.Ex: develop. NB:When we need to        |
 * |                         |        | provide a list of images, a pipe (|) is used as a separator.                |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | REC_BRANCHES            | String |  List the names of your staging branches.Ex: staging. NB:When we need to    |
 * |                         |        | provide a list of images, a pipe (|) is used as a separator.                |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | RELEASE_BRANCHES        | String |  List the names of your release branches.Ex: release.NB:When we need to     |
 * |                         |        | provide a list of images, a pipe (|) is used as a separator.                |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | DEV_NAMESPACE           | String |  Specify the name of your development namespace on OpenShift                |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | REC_NAMESPACE           | String |  Specify the name of your staging namespace on OpenShift                    |
 * +-------------------------+--------+-----------------------------------------------------------------------------+
 * | ISOPROD_NAMESPACE       | String |  Specify the names of your release namespace on OpenShift                   |
 * +-------------------------+--------+-----------------------------------------------------------------------------+

 *
 * Stages:
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Stage                              | Description                                                                 | Mandatory Variables                                                         |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Git SCM                            |  Function: gitscm.checkoutCode() -- This stage analyzes information about   | N/A                                                                         |
 * |                                    | code changes in the Jenkins build. It shows commit details, ignores those   |                                                                             |
 * |                                    | assigned by "Jenkins" or contain "maven-release-plugin" in the message, and |                                                                             |
 * |                                    | rolls back the build if necessary.  [Documentation](https://minify.orange-  |                                                                             |
 * |                                    | sonatel.com/UVHvr)                                                          |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Update version                     |  Function: versioning.updateVersion() -- This step is triggered after the   | TECHNOLOGY, PACKAGE_FILENAME, RELEASE_BRANCHES                              |
 * |                                    | SCM recovery step. It checks if the package file exists, updates the        |                                                                             |
 * |                                    | application version, commits the change, and handles tagging and pushing    |                                                                             |
 * |                                    | changes to Git.  [Documentation](https://minify.orange-sonatel.com/pWleb)   |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Build                              |  Function: buildApp.mainBuild() -- This step compiles the application code  | TECHNOLOGY                                                                  |
 * |                                    | and installs dependencies based on the specified technology (PHP, Java,     |                                                                             |
 * |                                    | NodeJS).  [Documentation](https://minify.orange-sonatel.com/xl7kL)          |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | SonarQube Scan                     |  Function: scanSonar.mainScanSonar() -- This step performs code quality     | SONAR_VERSION, PROJECT_KEY                                                  |
 * |                                    | analysis using SonarQube based on the specified technology (Java, PHP,      |                                                                             |
 * |                                    | NodeJS).  [Documentation](https://minify.orange-sonatel.com/jFznl)          |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Build and Push Docker docker image | Function: buildDockerImage.buildDocker() -- This step builds and pushes the | TEAM, RELEASE_BRANCHES, APP_NAME                                            |
 * |                                    | Docker image to the internal registry and, if on a release branch, to       |                                                                             |
 * |                                    | Docker Hub. [Documentation](https://minify.orange-sonatel.com/OZSHy)        |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Update image version               |  Function: versioning.updateImageVersionDev() -- This step updates the      | DEPLOYMENT_FILE_NAME, DEPLOYMENT_DIRECTORY                                  |
 * |                                    | image version in the deployment manifest.                                   |                                                                             |
 * |                                    | [Documentation](https://minify.orange-sonatel.com/pWleb)                    |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Deploy                             | Function: deployment.deploy() -- This step deploys the application to       | TEAM, APP_NAME, OPENSHIFT_TEMPLATE_NAME, DEPLOYMENT_DIRECTORY,              |
 * |                                    | OpenShift based on the branch and environment profile. It uses existing     | DEV_BRANCHES, REC_BRANCHES                                                  |
 * |                                    | Docker images, retrieves the appropriate OpenShift credentials and URL,     |                                                                             |
 * |                                    | applies the deployment configuration, and manages the deployment process.   |                                                                             |
 * |                                    | [Documentation](https://minify.orange-sonatel.com/gic59)                    |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Release                            | Function: getReleaseFromTechno.mainBuild() -- This step build release code  | RELEASE_BRANCHES, TECHNOLOGY                                                |
 * |                                    | and install dependencies for the specified technology, excluding            |                                                                             |
 * |                                    | development dependencies. [Documentation](https://minify.orange-            |                                                                             |
 * |                                    | sonatel.com/MrVVI)                                                          |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Confirm deploy to pprod            | Function: deployment.confirmDeploy() -- This step indicates whether the     | RELEASE_BRANCHES                                                            |
 * |                                    | deployment should be confirmed or canceled                                  |                                                                             |
 * |                                    | [Documentation](https://minify.orange-sonatel.com/gic59)                    |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Deploy release on PREPROD          | Function: deployment.syncArgo() -- This step synchronizes ArgoCD to bypass  | RELEASE_BRANCHES                                                            |
 * |                                    | the limitation of setting up a webhook directly. It downloads the ArgoCD    |                                                                             |
 * |                                    | CLI, makes it executable, then waits and syncs the specified ArgoCD         |                                                                             |
 * |                                    | application. [Documentation](https://minify.orange-sonatel.com/gic59)       |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+
 * | Sync                               | Function: deployment.syncArgo() -- This step indicates that synchronization | RELEASE_BRANCHES                                                            |
 * |                                    | with ArgoCD is in progress. [Documentation](https://minify.orange-          |                                                                             |
 * |                                    | sonatel.com/gic59)                                                          |                                                                             |
 * +------------------------------------+-----------------------------------------------------------------------------+-----------------------------------------------------------------------------+

 */

@Library("jenkins-shared-library-all") _

pipeline {
  agent {
      label "node20.19.0-bm"
  }

  environment {
    APP_NAME = 'scf-strapi-plugin-excel-export'
    TEAM = 'dsi_dif_ds'
    TECHNOLOGY = 'NodeJS'
    PACKAGE_FILENAME = 'package.json'
    SONAR_VERSION = 'v8'
    PROJECT_KEY = 'Strapi-Excel-Export'
    OPENSHIFT_TEMPLATE_NAME = 'sonatel-docker-image-deployment'
    DEV_BRANCHES = 'test_shared_library_nodejs|develop'
    REC_BRANCHES = "staging"
    RELEASE_BRANCHES = 'release'
    registry = "http://nexus.tools.orange-sonatel.com/nexus/repository/npm-private"
    NEXUS_CREDS = credentials('nexus-creds')
  }

  options {
    timeout(time: 120, unit: 'MINUTES')
  }

  stages {
    stage('🐝 Git SCM') {
      steps {
        script {
          gitscm.checkoutCode()
        }
      }
    }

    stage('📦 Install') {
      steps {
        sh "yarn install --frozen-lockfile"
      }
    }

    // stage('🧹 Lint') {
    //   steps {
    //     sh "yarn lint"
    //     sh "yarn format:check"
    //   }
    // }

    stage('🧪 Test') {
      steps {
        sh "yarn test --ci --coverage"
      }
      post {
        always {
          archiveArtifacts artifacts: 'coverage/**', allowEmptyArchive: true
        }
      }
    }

    stage('🏗️ [NEXUS] Build') {
      steps {
        sh "yarn build"
        sh "ls -l dist"
      }
    }

    stage('🧭 [NEXUS] Prepare') {
        steps {
          script {
            sh """
            echo "registry=http://nexus.tools.orange-sonatel.com/nexus/repository/npm-private" > .npmrc
            echo "_auth = \$(echo -n $NEXUS_CREDS_USR:$NEXUS_CREDS_PSW | base64)" >> .npmrc
            echo "email = jenkins@orange-sonatel.com" >> .npmrc
            echo "always-auth = true" >> .npmrc
            """
          }
        }
      }

    stage('🚀 [NEXUS] Upload') {
      steps {
        sh "yarn publish"
      }
    }

    stage('[NEXUS] Upload') {
      steps {
        sh "yarn publish"
      }
    }

    stage('🗒️ Update version') {
      steps {
        script {
          versioning.updateVersion()
          stash includes: '**/*', name: 'app'
        }
      }
    }

  }

  post {
    failure {
      script {
        postAction.postaction()
      }
    }

    cleanup{
      cleanWs()
    }
  }
}