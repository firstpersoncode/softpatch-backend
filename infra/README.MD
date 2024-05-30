# Softpatch Backend Infrastructure/CI Pipeline

This document outlines the Continuous Integration (CI) pipeline and infrastructure setup for Softpatch backend.

## Pipeline Overview
1. **CI/CD Tool**: GitLab CI is employed for the CI pipeline.
2. **Pipeline Triggers**: The pipeline is triggered when code changes are merged into the `main` branch.
3. **Pipeline Steps**:

![](https://i.imgur.com/i2o3kqc.png)

   - **Build**: Upon trigger, the pipeline initiates a build process which involves building the Docker image and pushing it to the GitLab Container Registry.
   - **Push to AWS ECR**: After successful build, the Docker image is pushed to AWS ECR (Elastic Container Registry) to prepare for deployment.
   - **Deploy to Staging**: The Docker image is automatically deployed to the staging environment at [api-staging.softpatch.online](api-staging.softpatch.online) with the version number `{{package.json version}}.{{buildNumber}}-staging`. (eg. `1.0.0.12-staging`)
   - **Destroy Staging (Manual Trigger)**: This step allows manual triggering to destroy the staging deployment. It's useful during periods of inactivity or for cost-saving purposes.
   - **Deploy to Production (Manual Trigger)**: This step deploys the Docker image to the production environment at [api.softpatch.online](api.softpatch.online) with the version number `{{package.json version}}.{{buildNumber}}`. (eg. `1.0.0.12`)

### Checking Deployment Success

Verify the deployment by follow these steps:

1. **GitHub Job Status**: Check the GitHub job running the deployment. Ensure it displays a green check icon and "Job succeeded" text.

2. **Outputs**: The deployment job should provide the following outputs:
   - **buildNumber**: This is the GitLab internal pipeline ID (IID) for the project.
   - **logGroupName**: Name of the CloudWatch log group where you can access logs related to the deployed instance.
   - **url**: Deployment URL where the application is accessible.

![](https://i.imgur.com/OTEHja5.png)
  
3. **Verify Build Number**:
   - Access the deployed application at `{{url}}/api`.
   - Check if the version displayed contains the correct build number (`{{package.json version}}.{{buildNumber}}-{{enviroment}}`).

![](https://i.imgur.com/N4StUOb.png)

### Accessing Logs

To access logs from AWS CloudWatch Logs via the command line interface (CLI), you can use the AWS Command Line Interface (AWS CLI).

#### Prerequisites:

1. **AWS CLI**: Ensure you have the AWS CLI installed and configured with appropriate credentials.

#### Steps to Access Logs via CLI:
1. **Get Log Group Name**: You can see the name of the log group from the output of the pipeline. Example, from above, it is *softpatch-api-staging-logs*.

2. **List Log Streams**: You can list the log streams within that log group using this command:

    ```bash
    $ aws logs describe-log-streams --log-group-name <log-group-name>
    ```

3. **Get Log Events**: After identifying the log stream you want to retrieve logs from, you can use the aws logs get-log-events command to fetch log events:

    ```bash
    $ aws logs get-log-events --log-group-name <log-group-name> --log-stream-name <log-stream-name>

    ```

4. **Tailing**: You can also tail the logs using the following command:

    ```bash
    aws logs tail <log-group-name> --log-stream-names <log-stream-name>
    ```



### Updating Environment Variables

Environment variables for the Softpatch backend are stored securely in GitLab CI/CD secrets. These variables are injected into the pipelines during execution. To update these variables, follow these steps:

1. **Access GitLab CI/CD Secrets**: Go to Settings -> CI/CD -> Variables in your GitLab project settings. Here, you can view, add, edit, or remove environment variables used in your CI/CD pipelines.

2. **Edit Environment Variables**:
   - To update existing variables, find the variable you wish to modify and edit its value accordingly.
   - To add a new variable, click on "Add Variable", enter the variable name and its value, and save the changes.

3. **Update Infrastructure Configuration**: If you've added a new environment variable and it needs to be used in the infrastructure configuration, follow these additional steps:
   - Edit the file `infra/index.ts` in the project's repository.
   - Append the new variable name and value to the existing **environment** array in the infrastructure configuration.

### Reverting a Deployment
To revert or rollback a deployment, follow these steps:

1. **Identify Previous Pipeline**: Determine the previous pipeline where the application was successfully deployed before the current deployment.

2. **Rerun Deployment Stage**: Locate the deployment stage within the previous pipeline and rerun it to revert the application back to its previous state.

    ![](https://i.imgur.com/mU6q6lA.png)

3. **Verify Rollback**: After rerunning the deployment stage, verify that the application has been reverted successfully. Ensure that any introduced issues or bugs are resolved.

4. **Hotfix Implementation**: While rollback provides a temporary fix, address the underlying issues promptly. Implement a hotfix to address the root cause of the problem and prevent similar issues in future deployments.

## Things to Do / Enhancements

1. **Registry Cleanup**: Implement a mechanism to cleanup registries regularly. This should involve deleting older images to prevent excessive consumption of space on both AWS ECR and GitLab registry. Regular cleanup ensures efficient resource utilization and avoids unnecessary costs.

2. **Production Deployment Reminder**: As of April 25, 2024, production deployment will fail due to unset environment variables. Ensure that environment variables are properly configured before attempting production deployment.