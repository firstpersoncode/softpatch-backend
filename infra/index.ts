import * as pulumi from '@pulumi/pulumi';
import * as aws from '@pulumi/aws';

const stack = pulumi.getStack();

const appName = process.env.APP_NAME;
const appPort = process.env.APP_PORT ? parseInt(process.env.APP_PORT) : 8000;
const appSuffix = stack === 'production' ? '' : `-${stack}`;
const subdomain =
  stack === 'production'
    ? process.env.SUBDOMAIN || ''
    : `${process.env.SUBDOMAIN}-${stack}`;
const domain = process.env.DOMAIN || '';
const hostedZoneId = process.env.AWS_HOSTED_ZONE_ID || '';
const repository = process.env.AWS_ECR_REPOSITORY;
const ciImageTag = process.env.CI_PIPELINE_IID;
const namespace = `${appName}-api${appSuffix}`;
const image = `${repository}/${appName}:${ciImageTag}`;

const config = new pulumi.Config();
const awsRegion = config.require('awsRegion');

/**
 * Add environment variables here
 * Note: variables should come from the ci/cd secrets and not hardcoded
 * */
const environment = [
  { name: 'BUILD_ENV', value: process.env.BUILD_ENV },
  { name: 'APP_URI', value: process.env.APP_URI },
  { name: 'APP_NAME', value: appName },
  { name: 'APP_PORT', value: appPort.toString() }, // pulumi only accepts string values
  { name: 'JWT_SECRET', value: process.env.JWT_SECRET },
  { name: 'DB_HOST', value: process.env.DB_HOST },
  { name: 'DB_PORT', value: process.env.DB_PORT },
  { name: 'DB_NAME', value: process.env.DB_NAME },
  { name: 'DB_USERNAME', value: process.env.DB_USERNAME },
  { name: 'DB_PASSWORD', value: process.env.DB_PASSWORD },
  { name: 'SENDGRID_API_KEY', value: process.env.SENDGRID_API_KEY },
  {
    name: 'SENDGRID_VALID_SENDER',
    value: process.env.SENDGRID_VALID_SENDER,
  },
  {
    name: 'RESEND_API_KEY',
    value: process.env.RESEND_API_KEY,
  },
  {
    name: 'RESEND_VALID_SENDER',
    value: process.env.RESEND_VALID_SENDER,
  },
  { name: 'ALLOWED_ORIGINS', value: process.env.ALLOWED_ORIGINS },
  { name: 'BUILD_NUMBER', value: ciImageTag },
  { name: 'APP_ENVIRONMENT', value: process.env.APP_ENVIRONMENT },

  { name: 'APP_AWS_REGION', value: process.env.APP_AWS_REGION },
  { name: 'APP_AWS_ACCESS_KEY', value: process.env.APP_AWS_ACCESS_KEY },
  { name: 'APP_AWS_SECRET_KEY', value: process.env.APP_AWS_SECRET_KEY },
  { name: 'APP_AWS_S3_NAME', value: process.env.APP_AWS_S3_NAME },
  { name: 'ZOHO_CONSUMER_URI', value: process.env.ZOHO_CONSUMER_URI },
  { name: 'ZOHO_CONSUMER_KEY', value: process.env.ZOHO_CONSUMER_KEY },

  { name: 'APP_FRONTEND_URI', value: process.env.APP_FRONTEND_URI },

  {
    name: 'GOOGLE_CLIENT_ID',
    value: process.env.GOOGLE_CLIENT_ID,
  },
  {
    name: 'GOOGLE_CLIENT_SECRET',
    value: process.env.GOOGLE_CLIENT_SECRET,
  },
  {
    name: 'GITHUB_CLIENT_ID',
    value: process.env.GITHUB_CLIENT_ID,
  },
  {
    name: 'GITHUB_CLIENT_SECRET',
    value: process.env.GITHUB_CLIENT_SECRET,
  },
  {
    name: 'RABBITMQ_URL',
    value: process.env.RABBITMQ_URL,
  },
  {
    name: 'DOMAIN',
    value: process.env.DOMAIN,
  },
];

// Create a VPC
const vpc = new aws.ec2.DefaultVpc(`${namespace}-vpc`, {
  tags: {
    Name: 'Default VPC',
  },
});

// create default subnets
const defaultAz1 = new aws.ec2.DefaultSubnet(`${namespace}-az1`, {
  availabilityZone: 'ap-southeast-1a',
  tags: {
    Name: 'Default subnet for ap-southeast-1a',
  },
});

const defaultAz2 = new aws.ec2.DefaultSubnet(`${namespace}-az2`, {
  availabilityZone: 'ap-southeast-1b',
  tags: {
    Name: 'Default subnet for ap-southeast-1b',
  },
});

const defaultAz3 = new aws.ec2.DefaultSubnet(`${namespace}-az3`, {
  availabilityZone: 'ap-southeast-1c',
  tags: {
    Name: 'Default subnet for ap-southeast-1c',
  },
});

const subnets = [defaultAz1.id, defaultAz2.id, defaultAz3.id];

// Create a security group for the ECS tasks
const ecsSecurityGroup = new aws.ec2.SecurityGroup(
  `${namespace}-sg`,
  {
    description: 'Security group for ECS tasks',
    vpcId: vpc.id,
    ingress: [
      {
        protocol: 'tcp',
        fromPort: appPort,
        toPort: appPort,
        cidrBlocks: ['0.0.0.0/0'], // Allow ALB to reach ECS
      },
      {
        protocol: 'tcp',
        fromPort: 80,
        toPort: 80,
        cidrBlocks: ['0.0.0.0/0'], // HTTP redirect
      },
      {
        protocol: 'tcp',
        fromPort: 443,
        toPort: 443,
        cidrBlocks: ['0.0.0.0/0'], // HTTPS
      },
    ],
    egress: [
      {
        protocol: '-1',
        fromPort: 0,
        toPort: 0,
        cidrBlocks: ['0.0.0.0/0'],
      },
    ],
  },
  {
    ignoreChanges: ['description'],
  },
);

// Create an ECS cluster
const cluster = new aws.ecs.Cluster(`${namespace}-cluster`, {
  name: `${namespace}-cluster`,
});

// Create an IAM role for ECS task execution
const taskExecutionRole = new aws.iam.Role(`${namespace}-task-execution-role`, {
  assumeRolePolicy: JSON.stringify({
    Version: '2012-10-17',
    Statement: [
      {
        Effect: 'Allow',
        Principal: {
          Service: 'ecs-tasks.amazonaws.com',
        },
        Action: 'sts:AssumeRole',
      },
    ],
  }),
});

// Attach necessary policies to the task execution role
new aws.iam.RolePolicyAttachment(`${namespace}-task-execution-policy`, {
  role: taskExecutionRole.name,
  policyArn: aws.iam.ManagedPolicy.AmazonECSTaskExecutionRolePolicy,
});

// Create CloudWatch Logs groups
const apiLogGroup = new aws.cloudwatch.LogGroup(`${namespace}-api-logs`, {
  name: `${namespace}-api-logs`,
  retentionInDays: 7,
});

const workerLogGroup = new aws.cloudwatch.LogGroup(`${namespace}-worker-logs`, {
  name: `${namespace}-worker-logs`,
  retentionInDays: 7,
});

// Create API task definition (separate from worker)
const apiTaskDefinition = new aws.ecs.TaskDefinition(`${namespace}-api-task`, {
  family: `${namespace}-api-task`,
  cpu: stack === 'production' ? '512' : '256',
  memory: stack === 'production' ? '1024' : '512',
  networkMode: 'awsvpc',
  requiresCompatibilities: ['FARGATE'],
  executionRoleArn: taskExecutionRole.arn,
  taskRoleArn: taskExecutionRole.arn,
  containerDefinitions: JSON.stringify([
    {
      name: `${namespace}-api-container`,
      image: image,
      cpu: stack === 'production' ? 512 : 256,
      memory: stack === 'production' ? 1024 : 512,
      essential: true,
      portMappings: [
        {
          name: `${namespace}-port--tcp-${appPort}`,
          containerPort: appPort,
          hostPort: appPort,
          protocol: 'tcp',
          appProtocol: 'http',
        },
      ],
      environment,
      command: ['node', 'dist/src/main.js'],
      healthCheck: {
        command: [
          'CMD-SHELL',
          `wget --no-verbose --tries=1 --spider http://localhost:${appPort}/health || exit 1`,
        ],
        interval: 30,
        timeout: 5,
        retries: 3,
        startPeriod: 60,
      },
      logConfiguration: {
        logDriver: 'awslogs',
        options: {
          'awslogs-group': `${namespace}-api-logs`,
          'awslogs-region': awsRegion,
          'awslogs-stream-prefix': 'api',
          'awslogs-create-group': 'true',
        },
      },
    },
  ]),
});

let workerTaskDefinition: aws.ecs.TaskDefinition | undefined;
if (stack === 'production') {
  // Create Worker task definition (separate from API)
  workerTaskDefinition = new aws.ecs.TaskDefinition(
    `${namespace}-worker-task`,
    {
      family: `${namespace}-worker-task`,
      cpu: '256',
      memory: '512',
      networkMode: 'awsvpc',
      requiresCompatibilities: ['FARGATE'],
      executionRoleArn: taskExecutionRole.arn,
      taskRoleArn: taskExecutionRole.arn,
      containerDefinitions: JSON.stringify([
        {
          name: `${namespace}-worker-container`,
          image: image,
          cpu: 256,
          memory: 512,
          essential: true,
          environment,
          command: ['node', 'dist/src/worker/main.js'],
          logConfiguration: {
            logDriver: 'awslogs',
            options: {
              'awslogs-group': `${namespace}-worker-logs`,
              'awslogs-region': awsRegion,
              'awslogs-stream-prefix': 'worker',
              'awslogs-create-group': 'true',
            },
          },
        },
      ]),
    },
  );
}

// Load balancer (Production only - saves ~$16-20/month in staging)
let alb: aws.lb.LoadBalancer | undefined;
let targetGroup: aws.lb.TargetGroup | undefined;
let listener: aws.lb.Listener | undefined;

if (stack === 'production') {
  // Create an Application Load Balancer
  alb = new aws.lb.LoadBalancer(`${namespace}-alb`, {
    name: `${namespace}-alb`,
    internal: false,
    loadBalancerType: 'application',
    securityGroups: [ecsSecurityGroup.id],
    subnets,
    enableDeletionProtection: true,
    tags: {
      Name: `${namespace}-alb`,
      Environment: stack,
    },
  });

  // Create a target group for the ECS service
  targetGroup = new aws.lb.TargetGroup(`${namespace}-tg`, {
    port: appPort,
    protocol: 'HTTP',
    targetType: 'ip',
    vpcId: vpc.id,
    loadBalancingAlgorithmType: 'round_robin',
    healthCheck: {
      enabled: true,
      healthyThreshold: 2,
      unhealthyThreshold: 3,
      timeout: 5,
      interval: 30,
      path: '/health',
      matcher: '200',
      protocol: 'HTTP',
      port: 'traffic-port',
    },
    deregistrationDelay: 30,
    stickiness: {
      type: 'lb_cookie',
      enabled: false,
    },
  });

  // Create an SSL certificate for the ALB
  const certificate = new aws.acm.Certificate(`${namespace}-cert`, {
    domainName: `${subdomain}.${domain}`,
    validationMethod: 'DNS',
  });

  // Validate the SSL certificate
  const certificateValidation = new aws.route53.Record(
    `${namespace}-cert-validation`,
    {
      name: certificate.domainValidationOptions[0].resourceRecordName!,
      zoneId: hostedZoneId,
      type: certificate.domainValidationOptions[0].resourceRecordType!,
      records: [certificate.domainValidationOptions[0].resourceRecordValue!],
      ttl: 60,
    },
  );

  new aws.acm.CertificateValidation(`${namespace}-cert-validation`, {
    certificateArn: certificate.arn,
    validationRecordFqdns: [certificateValidation.fqdn],
  });

  // Create a listener for the load balancer
  listener = new aws.lb.Listener(
    `${namespace}-listener`,
    {
      loadBalancerArn: alb.arn,
      port: 443,
      protocol: 'HTTPS',
      sslPolicy: 'ELBSecurityPolicy-2016-08',
      certificateArn: certificate.arn,
      defaultActions: [
        {
          type: 'forward',
          targetGroupArn: targetGroup.arn,
        },
      ],
    },
    {
      dependsOn: [certificateValidation, targetGroup],
    },
  );

  // Add HTTP listener that redirects to HTTPS
  // new aws.lb.Listener(
  //   `${namespace}-http-listener`,
  //   {
  //     loadBalancerArn: alb.arn,
  //     port: 80,
  //     protocol: 'HTTP',
  //     defaultActions: [
  //       {
  //         type: 'redirect',
  //         redirect: {
  //           port: '443',
  //           protocol: 'HTTPS',
  //           statusCode: 'HTTP_301',
  //         },
  //       },
  //     ],
  //   },
  //   {
  //     dependsOn: [alb, targetGroup],
  //   },
  // );
}

// Create an ECS service for API
const apiServiceConfig: aws.ecs.ServiceArgs = {
  name: `${namespace}-api-service`,
  cluster: cluster.arn,
  taskDefinition: apiTaskDefinition.arn,
  desiredCount: 1,
  launchType: 'FARGATE',
  platformVersion: 'LATEST',
  networkConfiguration: {
    subnets,
    assignPublicIp: true,
    securityGroups: [ecsSecurityGroup.id],
  },
  deploymentMaximumPercent: 100,
  deploymentMinimumHealthyPercent: 0,
  enableExecuteCommand: true,
};

// Add load balancer config only for production
if (stack === 'production' && targetGroup && listener) {
  apiServiceConfig.loadBalancers = [
    {
      targetGroupArn: targetGroup.arn,
      containerName: `${namespace}-api-container`,
      containerPort: appPort,
    },
  ];
  apiServiceConfig.healthCheckGracePeriodSeconds = 60;
}

const apiService = new aws.ecs.Service(
  `${namespace}-api-service`,
  apiServiceConfig,
  stack === 'production' && listener
    ? { dependsOn: [listener, apiTaskDefinition] }
    : { dependsOn: [apiTaskDefinition] },
);

// Create an ECS service for Worker (Production only - no worker needed in staging)
let workerService: aws.ecs.Service | undefined;
if (stack === 'production' && workerTaskDefinition) {
  workerService = new aws.ecs.Service(
    `${namespace}-worker-service`,
    {
      name: `${namespace}-worker-service`,
      cluster: cluster.arn,
      taskDefinition: workerTaskDefinition.arn,
      desiredCount: 1,
      launchType: 'FARGATE',
      platformVersion: 'LATEST',
      networkConfiguration: {
        subnets,
        assignPublicIp: true,
        securityGroups: [ecsSecurityGroup.id],
      },
      deploymentMaximumPercent: 100,
      deploymentMinimumHealthyPercent: 0,
      enableExecuteCommand: true,
    },
    { dependsOn: [workerTaskDefinition] },
  );
}

// Create Route 53 record for the subdomain
if (stack === 'production' && alb) {
  // Production: Point to ALB
  new aws.route53.Record(
    `${namespace}-subdomain-record`,
    {
      name: subdomain,
      zoneId: hostedZoneId,
      type: aws.route53.RecordType.CNAME,
      ttl: 300,
      records: [alb.dnsName],
    },
    {
      replaceOnChanges: ['records'],
    },
  );
} else {
  // Staging: Auto-update DNS with task IP using Lambda
  // Create IAM role for Lambda
  //   const lambdaRole = new aws.iam.Role(`${namespace}-dns-updater-role`, {
  //     assumeRolePolicy: JSON.stringify({
  //       Version: '2012-10-17',
  //       Statement: [
  //         {
  //           Action: 'sts:AssumeRole',
  //           Principal: { Service: 'lambda.amazonaws.com' },
  //           Effect: 'Allow',
  //         },
  //       ],
  //     }),
  //   });
  //   // Attach policies to Lambda role
  //   new aws.iam.RolePolicyAttachment(`${namespace}-dns-updater-basic`, {
  //     role: lambdaRole.name,
  //     policyArn:
  //       'arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole',
  //   });
  //   new aws.iam.RolePolicyAttachment(`${namespace}-dns-updater-ecs`, {
  //     role: lambdaRole.name,
  //     policyArn: 'arn:aws:iam::aws:policy/AmazonECS_FullAccess',
  //   });
  //   // Inline policy for Route53 updates
  //   new aws.iam.RolePolicy(`${namespace}-dns-updater-route53`, {
  //     role: lambdaRole.id,
  //     policy: JSON.stringify({
  //       Version: '2012-10-17',
  //       Statement: [
  //         {
  //           Effect: 'Allow',
  //           Action: [
  //             'route53:ChangeResourceRecordSets',
  //             'route53:ListResourceRecordSets',
  //           ],
  //           Resource: `arn:aws:route53:::hostedzone/${hostedZoneId}`,
  //         },
  //         {
  //           Effect: 'Allow',
  //           Action: ['ec2:DescribeNetworkInterfaces'],
  //           Resource: '*',
  //         },
  //       ],
  //     }),
  //   });
  //   // Lambda function to update DNS
  //   const dnsUpdaterLambda = new aws.lambda.Function(`${namespace}-dns-updater`, {
  //     runtime: 'nodejs20.x',
  //     role: lambdaRole.arn,
  //     handler: 'index.handler',
  //     timeout: 60,
  //     environment: {
  //       variables: {
  //         HOSTED_ZONE_ID: hostedZoneId,
  //         DOMAIN_NAME: `${subdomain}.${domain}`,
  //         CLUSTER_NAME: cluster.name,
  //         SERVICE_NAME: apiService.name,
  //       },
  //     },
  //     code: new pulumi.asset.AssetArchive({
  //       'index.js': new pulumi.asset.StringAsset(`
  // const { ECSClient, ListTasksCommand, DescribeTasksCommand } = require('@aws-sdk/client-ecs');
  // const { EC2Client, DescribeNetworkInterfacesCommand } = require('@aws-sdk/client-ec2');
  // const { Route53Client, ChangeResourceRecordSetsCommand } = require('@aws-sdk/client-route-53');
  // const ecs = new ECSClient();
  // const ec2 = new EC2Client();
  // const route53 = new Route53Client();
  // exports.handler = async (event) => {
  //   console.log('Event:', JSON.stringify(event));
  //   const cluster = process.env.CLUSTER_NAME;
  //   const service = process.env.SERVICE_NAME;
  //   const hostedZoneId = process.env.HOSTED_ZONE_ID;
  //   const domainName = process.env.DOMAIN_NAME;
  //   try {
  //     // Get running tasks
  //     const tasksResponse = await ecs.send(new ListTasksCommand({
  //       cluster,
  //       serviceName: service,
  //       desiredStatus: 'RUNNING'
  //     }));
  //     if (!tasksResponse.taskArns || tasksResponse.taskArns.length === 0) {
  //       console.log('No running tasks found');
  //       return { statusCode: 200, body: 'No tasks running' };
  //     }
  //     // Get task details
  //     const taskDetails = await ecs.send(new DescribeTasksCommand({
  //       cluster,
  //       tasks: [tasksResponse.taskArns[0]]
  //     }));
  //     // Find network interface ID
  //     let eniId = null;
  //     const task = taskDetails.tasks[0];
  //     for (const attachment of task.attachments || []) {
  //       if (attachment.type === 'ElasticNetworkInterface') {
  //         for (const detail of attachment.details || []) {
  //           if (detail.name === 'networkInterfaceId') {
  //             eniId = detail.value;
  //             break;
  //           }
  //         }
  //       }
  //     }
  //     if (!eniId) {
  //       console.log('Network interface not found');
  //       return { statusCode: 404, body: 'ENI not found' };
  //     }
  //     // Get public IP
  //     const eniResponse = await ec2.send(new DescribeNetworkInterfacesCommand({
  //       NetworkInterfaceIds: [eniId]
  //     }));
  //     const publicIp = eniResponse.NetworkInterfaces[0].Association.PublicIp;
  //     console.log(\`Found public IP: \${publicIp}\`);
  //     // Update Route53
  //     await route53.send(new ChangeResourceRecordSetsCommand({
  //       HostedZoneId: hostedZoneId,
  //       ChangeBatch: {
  //         Changes: [{
  //           Action: 'UPSERT',
  //           ResourceRecordSet: {
  //             Name: domainName,
  //             Type: 'A',
  //             TTL: 60,
  //             ResourceRecords: [{ Value: publicIp }]
  //           }
  //         }]
  //       }
  //     }));
  //     console.log(\`DNS updated: \${domainName} -> \${publicIp}\`);
  //     return { statusCode: 200, body: \`Updated \${domainName} to \${publicIp}\` };
  //   } catch (error) {
  //     console.error('Error:', error);
  //     throw error;
  //   }
  // };
  // `),
  //     }),
  //   });
  //   // EventBridge rule to trigger Lambda on ECS task state changes
  //   const ecsEventRule = new aws.cloudwatch.EventRule(
  //     `${namespace}-task-change`,
  //     {
  //       eventPattern: cluster.arn.apply((arn) =>
  //         JSON.stringify({
  //           source: ['aws.ecs'],
  //           'detail-type': ['ECS Task State Change'],
  //           detail: {
  //             clusterArn: [arn],
  //             lastStatus: ['RUNNING'],
  //           },
  //         }),
  //       ),
  //     },
  //   );
  //   new aws.cloudwatch.EventTarget(`${namespace}-task-change-target`, {
  //     rule: ecsEventRule.name,
  //     arn: dnsUpdaterLambda.arn,
  //   });
  //   new aws.lambda.Permission(`${namespace}-eventbridge-invoke`, {
  //     action: 'lambda:InvokeFunction',
  //     function: dnsUpdaterLambda.name,
  //     principal: 'events.amazonaws.com',
  //     sourceArn: ecsEventRule.arn,
  //   });
  //   // No initial DNS record needed - Lambda will create it on first task start
  //   // Lambda uses UPSERT which creates the record if it doesn't exist
  //   console.log(
  //     `Staging: DNS auto-update enabled. Access via: http://${subdomain}.${domain}:8000`,
  //   );
  //   console.log(
  //     `Note: DNS record will be created automatically when first task starts (5-10 seconds after deployment)`,
  //   );
}

export const url =
  stack === 'production'
    ? `https://${subdomain}.${domain}`
    : `http://${subdomain}.${domain}:8000`;
export const buildNumber = ciImageTag || 'latest';
export const apiLogGroupName = apiLogGroup.name;
export const workerLogGroupName = workerLogGroup.name;
export const clusterName = cluster.name;
export const apiServiceName = apiService.name;
export const workerServiceName = workerService
  ? workerService.name
  : 'Not defined';
