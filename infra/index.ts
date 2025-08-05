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

  { name: 'APP_FRONTEND_ADMIN_URI', value: process.env.APP_FRONTEND_ADMIN_URI },
  {
    name: 'APP_FRONTEND_AGENCY_URI',
    value: process.env.APP_FRONTEND_AGENCY_URI,
  },
  {
    name: 'APP_FRONTEND_DEVELOPER_URI',
    value: process.env.APP_FRONTEND_DEVELOPER_URI,
  },
  {
    name: 'APP_FRONTEND_CLIENT_URI',
    value: process.env.APP_FRONTEND_CLIENT_URI,
  },
  {
    name: 'GOOGLE_CLIENT_ID',
    value: process.env.GOOGLE_CLIENT_ID,
  },
  {
    name: 'GOOGLE_CLIENT_SECRET',
    value: process.env.GOOGLE_CLIENT_SECRET,
  },
  {
    name: 'GOOGLE_REDIRECT_URI',
    value: process.env.GOOGLE_REDIRECT_URI,
  },
  {
    name: 'LINKEDIN_CLIENT_ID',
    value: process.env.LINKEDIN_CLIENT_ID,
  },
  {
    name: 'LINKEDIN_CLIENT_SECRET',
    value: process.env.LINKEDIN_CLIENT_SECRET,
  },
  {
    name: 'LINKEDIN_REDIRECT_URI',
    value: process.env.LINKEDIN_REDIRECT_URI,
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
const ecsSecurityGroup = new aws.ec2.SecurityGroup(`${namespace}-sg`, {
  description: 'Security group for Softpatch ECS tasks',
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
});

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

// Create a CloudWatch Logs group
const logGroup = new aws.cloudwatch.LogGroup(`${namespace}-logs`, {
  name: `${namespace}-logs`,
});

// Create a task definition
const taskDefinition = new aws.ecs.TaskDefinition(`${namespace}-task`, {
  family: `${namespace}-task`,
  cpu: '256',
  memory: '512',
  // cpu: '1024', // Increased from 256 to 1024 (1 vCPU)
  // memory: '2048', // Increased from 512 to 2048 (2GB)
  networkMode: 'awsvpc',
  requiresCompatibilities: ['FARGATE'],
  executionRoleArn: taskExecutionRole.arn,
  taskRoleArn: taskExecutionRole.arn,
  containerDefinitions: JSON.stringify([
    {
      name: `${namespace}-container`,
      image: image,
      cpu: 256,
      memory: 512,
      // cpu: 1024, // Increased CPU allocation
      // memory: 2048, // Increased memory allocation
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
      // Add health check for container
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
          'awslogs-group': `${namespace}-logs`,
          'awslogs-region': awsRegion,
          'awslogs-stream-prefix': 'ecs',
          'awslogs-create-group': 'true',
        },
      },
    },
  ]),
});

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
  loadBalancingAlgorithmType: 'least_outstanding_requests',
  // Health check configuration
  healthCheck: {
    enabled: true,
    healthyThreshold: 2,
    unhealthyThreshold: 5,
    timeout: 10,
    interval: 60,
    path: '/health',
    matcher: '200',
    protocol: 'HTTP',
    port: 'traffic-port',
  },
  // Deregistration delay
  deregistrationDelay: 30,
  // Connection draining
  stickiness: {
    type: 'lb_cookie',
    cookieDuration: 86400, // 24 hours
    enabled: true,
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

// Create an ECS service
const service = new aws.ecs.Service(
  `${namespace}-service`,
  {
    name: `${namespace}-service`,
    cluster: cluster.arn,
    taskDefinition: taskDefinition.arn,
    // desiredCount: 1,
    desiredCount: stack === 'production' ? 2 : 1,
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
        containerName: `${namespace}-container`,
        containerPort: appPort,
      },
    ],
    // Health check grace period
    healthCheckGracePeriodSeconds: 120,
    // Deployment configuration
    deploymentMaximumPercent: 200,
    deploymentMinimumHealthyPercent: 100,
    // Enable service discovery and monitoring
    enableExecuteCommand: true,
  },
  { dependsOn: [listener, taskDefinition] },
);

if (stack === 'production') {
  // Add HTTP listener that redirects to HTTPS
  new aws.lb.Listener(
    `${namespace}-http-listener`,
    {
      loadBalancerArn: alb.arn,
      port: 80,
      protocol: 'HTTP',
      defaultActions: [
        {
          type: 'redirect',
          redirect: {
            port: '443',
            protocol: 'HTTPS',
            statusCode: 'HTTP_301',
          },
        },
      ],
    },
    {
      dependsOn: [alb, targetGroup],
    },
  );
}

if (stack === 'production') {
  // Add Auto Scaling for ECS service (PRODUCTION ONLY)
  const autoScalingTarget = new aws.appautoscaling.Target(
    `${namespace}-scaling-target`,
    {
      maxCapacity: 4, // Maximum number of tasks
      minCapacity: 2, // Minimum number of tasks
      resourceId: pulumi.interpolate`service/${cluster.name}/${service.name}`,
      scalableDimension: 'ecs:service:DesiredCount',
      serviceNamespace: 'ecs',
    },
  );

  // CPU-based auto scaling policy
  new aws.appautoscaling.Policy(`${namespace}-cpu-scaling`, {
    name: `${namespace}-cpu-scaling`,
    policyType: 'TargetTrackingScaling',
    resourceId: autoScalingTarget.resourceId,
    scalableDimension: autoScalingTarget.scalableDimension,
    serviceNamespace: autoScalingTarget.serviceNamespace,
    targetTrackingScalingPolicyConfiguration: {
      targetValue: 70.0, // Target 70% CPU utilization
      predefinedMetricSpecification: {
        predefinedMetricType: 'ECSServiceAverageCPUUtilization',
      },
      scaleOutCooldown: 300, // 5 minutes
      scaleInCooldown: 300, // 5 minutes
    },
  });

  // Memory-based auto scaling policy
  new aws.appautoscaling.Policy(`${namespace}-memory-scaling`, {
    name: `${namespace}-memory-scaling`,
    policyType: 'TargetTrackingScaling',
    resourceId: autoScalingTarget.resourceId,
    scalableDimension: autoScalingTarget.scalableDimension,
    serviceNamespace: autoScalingTarget.serviceNamespace,
    targetTrackingScalingPolicyConfiguration: {
      targetValue: 80.0, // Target 80% memory utilization
      predefinedMetricSpecification: {
        predefinedMetricType: 'ECSServiceAverageMemoryUtilization',
      },
      scaleOutCooldown: 300, // 5 minutes
      scaleInCooldown: 300, // 5 minutes
    },
  });
} else {
  // Staging environment - No auto-scaling, fixed task count
  console.log(`Auto-scaling disabled for ${stack} environment`);
}

if (stack === 'production') {
  // Add WAF Web ACL
  const webAcl = new aws.wafv2.WebAcl(`${namespace}-waf`, {
    defaultAction: { allow: {} },
    scope: 'REGIONAL',
    visibilityConfig: {
      cloudwatchMetricsEnabled: true,
      metricName: `${namespace}-waf-metric`,
      sampledRequestsEnabled: true,
    },
    rules: [
      {
        name: 'RateLimit',
        priority: 1,
        overrideAction: { none: {} },
        statement: {
          rateBasedStatement: {
            limit: 2000, // 2000 requests per 5 minutes
            aggregateKeyType: 'IP',
          },
        },
        visibilityConfig: {
          cloudwatchMetricsEnabled: true,
          metricName: 'RateLimitRule',
          sampledRequestsEnabled: true,
        },
      },
      {
        name: 'AWSManagedRulesCommonRuleSet',
        priority: 2,
        overrideAction: { none: {} },
        statement: {
          managedRuleGroupStatement: {
            name: 'AWSManagedRulesCommonRuleSet',
            vendorName: 'AWS',
          },
        },
        visibilityConfig: {
          cloudwatchMetricsEnabled: true,
          metricName: 'CommonRuleSet',
          sampledRequestsEnabled: true,
        },
      },
    ],
  });

  // Associate WAF with ALB
  new aws.wafv2.WebAclAssociation(`${namespace}-waf-association`, {
    resourceArn: alb.arn,
    webAclArn: webAcl.arn,
  });
} else {
  // Staging environment - No WAF
  console.log(`WAF disabled for ${stack} environment`);
}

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
export const logGroupName = logGroup.name;
