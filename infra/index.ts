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
  {
    name: 'HEADER_AUTHENTICATION_KEY',
    value: process.env.HEADER_AUTHENTICATION_KEY,
  },
  {
    name: 'ADMIN_REGISTER_KEY',
    value: process.env.ADMIN_REGISTER_KEY,
  },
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
  cpu: '256',
  memory: '512',
  networkMode: 'awsvpc',
  requiresCompatibilities: ['FARGATE'],
  executionRoleArn: taskExecutionRole.arn,
  taskRoleArn: taskExecutionRole.arn,
  containerDefinitions: JSON.stringify([
    {
      name: `${namespace}-api-container`,
      image: image,
      cpu: 256,
      memory: 512,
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

// Create Worker task definition (separate from API)
const workerTaskDefinition = new aws.ecs.TaskDefinition(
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

// Load balancer
// Create an Application Load Balancer
const alb = new aws.lb.LoadBalancer(`${namespace}-alb`, {
  name: `${namespace}-alb`,
  internal: false,
  loadBalancerType: 'application',
  securityGroups: [ecsSecurityGroup.id],
  subnets,
  enableDeletionProtection: stack === 'production',
  tags: {
    Name: `${namespace}-alb`,
    Environment: stack,
  },
});

// Create a target group for the ECS service
const targetGroup = new aws.lb.TargetGroup(`${namespace}-tg`, {
  port: appPort,
  protocol: 'HTTP',
  targetType: 'ip',
  vpcId: vpc.id,
  // Load balancer algorithm
  loadBalancingAlgorithmType: 'round_robin',
  // ✅ FIX: Optimized health check configuration for faster failure detection
  healthCheck: {
    enabled: true,
    healthyThreshold: 2, // ✅ 2 consecutive successful checks = healthy
    unhealthyThreshold: 3, // ✅ FIX: Reduced from 5 to 3 for faster failure detection
    timeout: 5, // ✅ FIX: Reduced from 10s to 5s for faster response
    interval: 30, // ✅ FIX: Reduced from 60s to 30s for more frequent checks
    path: '/health', // ✅ Keep existing health endpoint
    matcher: '200', // ✅ Only 200 status is considered healthy
    protocol: 'HTTP',
    port: 'traffic-port',
  },
  // Deregistration delay
  deregistrationDelay: 30,
  // Connection draining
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
const listener = new aws.lb.Listener(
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

// Create an ECS service for API
const apiService = new aws.ecs.Service(
  `${namespace}-api-service`,
  {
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
    loadBalancers: [
      {
        targetGroupArn: targetGroup.arn,
        containerName: `${namespace}-api-container`,
        containerPort: appPort,
      },
    ],
    healthCheckGracePeriodSeconds: 60,
    deploymentMaximumPercent: 100,
    deploymentMinimumHealthyPercent: 100,
    enableExecuteCommand: true,
  },
  { dependsOn: [listener, apiTaskDefinition] },
);

// Create an ECS service for Worker (no load balancer needed)
const workerService = new aws.ecs.Service(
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
    // No load balancer for worker - it doesn't serve HTTP traffic
    deploymentMaximumPercent: 100, // Worker doesn't need rolling updates
    deploymentMinimumHealthyPercent: 0, // Allow full restart
    enableExecuteCommand: true,
  },
  { dependsOn: [workerTaskDefinition] },
);

// if (stack === 'production') {
//   // Add Auto Scaling for ECS service (PRODUCTION ONLY)
//   const autoScalingTarget = new aws.appautoscaling.Target(
//     `${namespace}-scaling-target`,
//     {
//       maxCapacity: 4, // Maximum number of tasks
//       minCapacity: 2, // Minimum number of tasks
//       resourceId: pulumi.interpolate`service/${cluster.name}/${service.name}`,
//       scalableDimension: 'ecs:service:DesiredCount',
//       serviceNamespace: 'ecs',
//     },
//   );

//   // ✅ FIX: Memory-based scaling (primary) - faster response
//   new aws.appautoscaling.Policy(`${namespace}-memory-scaling`, {
//     name: `${namespace}-memory-scaling`,
//     policyType: 'TargetTrackingScaling',
//     resourceId: autoScalingTarget.resourceId,
//     scalableDimension: autoScalingTarget.scalableDimension,
//     serviceNamespace: autoScalingTarget.serviceNamespace,
//     targetTrackingScalingPolicyConfiguration: {
//       targetValue: 75.0, // ✅ Lower threshold for faster scaling
//       predefinedMetricSpecification: {
//         predefinedMetricType: 'ECSServiceAverageMemoryUtilization',
//       },
//       scaleOutCooldown: 120, // ✅ 2 minutes - faster response
//       scaleInCooldown: 300, // ✅ 5 minutes - prevent rapid scaling
//     },
//   });

//   // ✅ FIX: CPU-based scaling (secondary) - higher threshold
//   new aws.appautoscaling.Policy(`${namespace}-cpu-scaling`, {
//     name: `${namespace}-cpu-scaling`,
//     policyType: 'TargetTrackingScaling',
//     resourceId: autoScalingTarget.resourceId,
//     scalableDimension: autoScalingTarget.scalableDimension,
//     serviceNamespace: autoScalingTarget.serviceNamespace,
//     targetTrackingScalingPolicyConfiguration: {
//       targetValue: 85.0, // ✅ Higher threshold to avoid conflicts
//       predefinedMetricSpecification: {
//         predefinedMetricType: 'ECSServiceAverageCPUUtilization',
//       },
//       scaleOutCooldown: 180, // ✅ 3 minutes
//       scaleInCooldown: 300, // ✅ 5 minutes
//     },
//   });
// } else {
//   // Staging environment - No auto-scaling, fixed task count
//   console.log(`Auto-scaling disabled for ${stack} environment`);
// }

// Create Route 53 record for the subdomain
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
    // Delete the record if it already exists
    replaceOnChanges: ['records'],
  },
);

export const url = `https://${subdomain}.${domain}`;
export const buildNumber = ciImageTag;
export const logGroupName = apiLogGroup.name;
export const workerLogGroupName = workerLogGroup.name;
