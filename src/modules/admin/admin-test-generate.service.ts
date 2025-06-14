import { BadRequestException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EntityTransactionService } from 'src/services/entity-transaction.service';
import { SkillTestRepository } from 'src/entities/skill-test/skill-test.entity';
import { SkillTestTaskFileRepository } from 'src/entities/skill-test/skill-test_task-file.entity';
import { SkillTestTaskRepository } from 'src/entities/skill-test/skill-test_task.entity';
import { SkillTestTaskQuestionRepository } from 'src/entities/skill-test/skill-test_task-question.entity';
import { OpenAiService } from 'src/services/openai.service';
import {
  TestGeneratedDto,
  TestGeneratedTaskDto,
  TestGeneratedTaskQuestionDto,
  TestGeneratePromptDto,
} from './admin.dtos';
import {
  FrameworkEntity,
  FrameworkRepository,
} from 'src/entities/framework.entity';

@Injectable()
export class AdminTestGenerateService {
  constructor(
    private readonly skillTestRepository: SkillTestRepository,
    private readonly skillTestTaskRepository: SkillTestTaskRepository,
    private readonly skillTestTaskFileRepository: SkillTestTaskFileRepository,
    private readonly skillTestTaskQuestionRepository: SkillTestTaskQuestionRepository,
    private readonly entityTransactionService: EntityTransactionService,
    private readonly openAiService: OpenAiService,
    private readonly frameworkRepository: FrameworkRepository,
  ) {}

  async readFile(files: any[]): Promise<string> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }
    const file = files[0];
    if (!file) throw new BadRequestException('File is required');

    const response = await this.openAiService.analyzePdfFile(file, {
      chunkSize: 10000,
      chunkOverlap: 1000,
    });

    return response;
  }

  async generateTest({
    prompt,
    fileAnalysis,
    settings,
  }: TestGeneratePromptDto): Promise<TestGeneratedDto> {
    if (!prompt) {
      throw new BadRequestException('Prompt is required');
    }

    const level = settings?.level;
    if (!level) {
      throw new BadRequestException('Level is required');
    }

    let selectedFrameworks = settings?.frameworks || [];

    const frameworks = await this.frameworkRepository.find();

    this.openAiService.clearSystemMessages();

    let systemMessageFileAnalysis;
    if (fileAnalysis && typeof fileAnalysis === 'string')
      systemMessageFileAnalysis = `
        Below is the analysis of the provided file:

        --- FILE ANALYSIS START ---
        ${fileAnalysis}
        --- FILE ANALYSIS END ---
    `;

    let systemMessage = `You are a professional software engineer and a senior interviewer. You will generate a title that suites perfectly based on the provided prompt${systemMessageFileAnalysis ? ' and provided file analysis' : ''}.`;

    systemMessage += `
    
    The skill test suitable for a user with "${level}" level on the current skill test.
    
    The title should not be wrapped by quotes or double quotes.
    The title should not exceed more than 10 words.`;

    this.openAiService.addSystemMessage(systemMessage);

    if (systemMessageFileAnalysis)
      this.openAiService.addSystemMessage(systemMessageFileAnalysis);

    if (selectedFrameworks && selectedFrameworks.length > 0) {
      this.openAiService.addSystemMessage(`
      The skill test should be relevant to the following tech stacks:
      ${selectedFrameworks.map((f) => `- ${f.name}`).join('\n')}
      `);
    } else {
      if (frameworks && frameworks.length > 0) {
        const listFrameworks = frameworks.map((f) => `- ${f.name}`).join('\n');
        const numberToSelect = Math.floor(Math.random() * (3 - 1 + 1)) + 1;

        const availableFrameworks = await this.openAiService.sendPrompt(
          `Based on the user's prompt, please select ${numberToSelect} framework${numberToSelect > 1 ? 's' : ''} from the following list that ${numberToSelect > 1 ? 'are' : 'is'} relevant to the skill test.

          --- USER PROMPT START ---
          ${prompt}
          --- USER PROMPT END ---

          --- LIST AVAILABLE FRAMEWORKS START ---
          ${listFrameworks}
          --- LIST AVAILABLE FRAMEWORKS END ---

          ${
            numberToSelect > 1
              ? `
            Please provide the selected frameworks in a comma-separated list of plain text without any additional text or explanation. For example: React, Node.js, Angular, Vue.js, Express.js

            Do not wrap the frameworks in quotes or double quotes.
            Do not use any additional text or explanation or markdowns, just provide the comma-separated list of frameworks in plain text.`
              : `
            Do not wrap the selected framework in quotes or double quotes.
            Do not use any additional text or explanation or markdowns, just provide the selected framework in plain text.`
          }
          `,

          {
            temperature: 0.1,
            consciseness: true,
          },
        );

        const generatedFrameworks = availableFrameworks
          .split(',')
          .map((f) => f.trim())
          .filter((f) => f)
          .map((f) => f.toLowerCase());

        if (generatedFrameworks.length) {
          selectedFrameworks = frameworks.filter((f) =>
            generatedFrameworks.includes(f.name.toLowerCase()),
          );

          const selectedFrameworksList = selectedFrameworks
            .map((f) => `- ${f.name}`)
            .join('\n');

          this.openAiService.addSystemMessage(`
            The skill test should be relevant to the following tech stacks:
            ${selectedFrameworksList}
            `);
        }
      }
    }

    const skillTestTitle = await this.openAiService.sendPrompt(
      `Skill test title based on this user's prompt:
        ${prompt}
        `,
      {
        temperature: 0.1,
        consciseness: true,
      },
    );

    this.openAiService.clearSystemMessages();

    systemMessage = `
    You are a professional software engineer and a senior interviewer. You will generate a detailed description based on this skill test "${skillTestTitle}" in html format.`;

    if (fileAnalysis && typeof fileAnalysis === 'string')
      systemMessage += ' and file analysis';

    systemMessage += `.
    
    The description suitable for a user with "${level}" level on the current skill test.`;

    this.openAiService.addSystemMessage(systemMessage);

    if (systemMessageFileAnalysis)
      this.openAiService.addSystemMessage(systemMessageFileAnalysis);

    this.openAiService.addSystemMessage(`
        The description should provide an overview of the skill test and its relevance to the skill test.

        The description is concise and clear that represents explanation of the skill test.

        Provide the description in html format, with the following structure but not limited to it:

        <h4>TITLE OF THE SKILL TEST DESCRIPTION</h4>
        <p>DESCRIPTION OF THE SKILL TEST, minimum 100 words, maximum 200 words</p>
        <ul>
            <li>List of key points or concepts related to the topic</li>
            <li>Another key point or concept</li>
            <li>And so on...</li>
        </ul>
        <p>OTHER NOTES, INSIGHT, ETC</p>
    `);

    this.openAiService.addSystemMessage(
      `Just provide the html string without being wrapped inside <html> or <body> tags, or any markdown for rendering html and without any additional text or explanation.
        
        something like this is strictly prohibited and incorrect:
        \`\`\`html

        ... content HTML ...

        \`\`\`

        this is the correct one, plain html string without anything other than just html tags:
        <h4>TITLE OF THE SKILL TEST DESCRIPTION</h4>
        <p>DESCRIPTION OF THE SKILL TEST, minimum 100 words, maximum 200 words</p>
        <ul>
            <li>List of key points or concepts related to the topic</li>
            <li>Another key point or concept</li>
            <li>And so on...</li>
        </ul>
        <p>OTHER NOTES, INSIGHT, ETC</p>
        `,
    );

    const skillTestDescription = await this.openAiService.sendPrompt(
      `Brief description for "${skillTestTitle}"`,
      {
        temperature: 0.4,
        consciseness: true,
      },
    );

    let selectedTags: FrameworkEntity[] = [];
    if (frameworks && frameworks.length > 0) {
      const listFrameworks = frameworks.map((f) => `- ${f.name}`).join('\n');
      const numberToSelect = Math.floor(Math.random() * (10 - 5 + 1)) + 1;

      const availableTags = await this.openAiService.sendPrompt(
        `Based on the skill test title and the description, please select ${numberToSelect} framework${numberToSelect > 1 ? 's' : ''} from the following list that ${numberToSelect > 1 ? 'are' : 'is'} relevant to the skill test.

          Skill test title: "${skillTestTitle}"

          --- SKILL TEST DESCRIPTION START ---
          ${skillTestDescription}
          --- SKILL TEST DESCRIPTION END ---

          --- LIST AVAILABLE FRAMEWORKS START ---
          ${listFrameworks}
          --- LIST AVAILABLE FRAMEWORKS END ---

          ${
            numberToSelect > 1
              ? `
            Please provide the selected frameworks in a comma-separated list of plain text without any additional text or explanation. For example: React, Node.js, Angular, Vue.js, Express.js

            Do not wrap the frameworks in quotes or double quotes.
            Do not use any additional text or explanation or markdowns, just provide the comma-separated list of frameworks in plain text.`
              : `
            Do not wrap the selected framework in quotes or double quotes.
            Do not use any additional text or explanation or markdowns, just provide the selected framework in plain text.`
          }
          `,

        {
          temperature: 0.1,
          consciseness: true,
        },
      );

      const generatedTags = availableTags
        .split(',')
        .map((f) => f.trim())
        .filter((f) => f)
        .map((f) => f.toLowerCase());

      if (generatedTags.length) {
        selectedTags = frameworks.filter((f) =>
          generatedTags.includes(f.name.toLowerCase()),
        );
      }
    }

    return {
      title: skillTestTitle,
      description: skillTestDescription,
      level,
      frameworks: selectedFrameworks,
      tags: selectedTags,
      duration_minutes: settings?.duration_minutes || null,
    };
  }

  async generateTask({
    test,
    fileAnalysis,
  }: TestGeneratePromptDto): Promise<TestGeneratedTaskDto> {
    if (!test) {
      throw new BadRequestException('Test is required');
    }

    const currTasks = test.tasks || [];

    let systemMessageFileAnalysis;
    if (fileAnalysis && typeof fileAnalysis === 'string')
      systemMessageFileAnalysis = `
        Below is the analysis of the provided file:

        --- FILE ANALYSIS START ---
        ${fileAnalysis}
        --- FILE ANALYSIS END ---
    `;

    this.openAiService.addSystemMessage(`
        You are a professional software engineer and a senior interviewer.

        You will generate a topic title for the skill test based on the provided prompt${systemMessageFileAnalysis ? ' and provided file analysis' : ''} and should be structured in a way that it can be used to generate questions later.
        `);

    if (systemMessageFileAnalysis)
      this.openAiService.addSystemMessage(systemMessageFileAnalysis);

    this.openAiService.addSystemMessage(`
            Topic is a concise and clear title that represents a specific area of knowledge or skill within the skill test.

            Topic basically a focus domain of knowledge or skill that will be covered in the skill test, and not a wide area of the subject, or an extended explanation of the skill test itself.

            The title should not be wrapped by quotes or double quotes.
            The title should be concise, clear, and should not exceed 5 words.

            Example:
            - Component Lifecycle
            - Promises and Async/Await
            - Concurrence
            - Cache system management
            - State Management
            - Performance Optimization
            - Code Splitting and Lazy Loading

            The topic should be relevant to the skill test and should be relevant to user that has "${test.level}" level on the current skill test.
        `);

    if (currTasks.length > 0)
      this.openAiService.addSystemMessage(`
        Below are the previously generated topics:
        ${currTasks.map((topic, index) => `${index + 1}. ${topic.name}`).join('\n')}

        You should exclude them from the generated topic and should not repeat them.
        And the next topic should be in order or the continuation of the previous topics, so if the last topic was "Introduction" or "Fundamental", the next topic should be something like "Performance Optimization" or "Code Splitting and Lazy Loading" or similar, but not repeating the previous topics.
      `);

    const skillTestTopicTitle = await this.openAiService.sendPrompt(
      `A topic title for "${test.title}"`,
      {
        temperature: 0.2,
        consciseness: true,
      },
    );

    this.openAiService.clearSystemMessages();

    this.openAiService.addSystemMessage(`
        You are a professional software engineer and a senior interviewer.

        You will generate a brief description for the topic "${skillTestTopicTitle}" in html format.
        The description should be concise, clear, and should not exceed 300 words.

        The description should provide an overview of the topic and its relevance to the skill test.

        Topic is a concise and clear title that represents a specific area of knowledge or skill within the skill test.

        Topic basically a focus domain of knowledge or skill that will be covered in the skill test.
        
        provide the description in html format, with the following structure but not limited to it:

        <h4>TITLE OF THE TOPIC</h4>
        <p>DESCRIPTION OF THE TOPIC, minimum 100 words, maximum 200 words</p>
        <ul>
            <li>List of key points or concepts related to the topic</li>
            <li>Another key point or concept</li>
            <li>And so on...</li>
        </ul>
        `);

    this.openAiService.addSystemMessage(
      `Just provide the html string without being wrapped inside <html> or <body> tags, or any markdown for rendering html and without any additional text or explanation.
        
        something like this is strictly prohibited and incorrect:
        \`\`\`html

        ... content HTML ...

        \`\`\`

        this is the correct one, plain html string without anything other than just html tags:
        <h4>TITLE OF THE TOPIC</h4>
        <p>DESCRIPTION OF THE TOPIC, minimum 100 words, maximum 200 words</p>
        <ul>
            <li>List of key points or concepts related to the topic</li>
            <li>Another key point or concept</li>
            <li>And so on...</li>
        </ul>
        `,
    );

    const skillTestTopicDescription = await this.openAiService.sendPrompt(
      `Brief description for "${skillTestTopicTitle}"`,
      {
        temperature: 0.4,
        consciseness: true,
      },
    );

    this.openAiService.clearSystemMessages();

    const cleanedUpMarkdown = skillTestTopicDescription
      .trim()
      .replace(/^```html/gm, '')
      .replace(/```$/gm, '');

    return {
      name: skillTestTopicTitle,
      description: cleanedUpMarkdown,
      questions: [],
    };
  }

  async generateQuestion({
    test,
    taskIndex,
  }: TestGeneratePromptDto): Promise<TestGeneratedTaskQuestionDto> {
    if (!test) {
      throw new BadRequestException('Test is required');
    }

    const currTasks = test.tasks || [];

    const currTask = currTasks[taskIndex];

    if (!currTask) {
      throw new BadRequestException(`Task with index ${taskIndex} not found`);
    }

    this.openAiService.addSystemMessage(`
        You are a professional software engineer and a senior interviewer.
          You will generate a question for the topic "${currTask.name}".`);

    this.openAiService.addSystemMessage(`
          The question should be concise, clear, and should not exceed 200 words.

          The question should be relevant to the topic and should be relevant to user that has "${test.level}" level on the current skill test.
        `);

    if (currTask.questions.length > 0)
      this.openAiService.addSystemMessage(`
          Below are the previously generated questions:
          ${currTask.questions
            .map((question, index) => `${index + 1}. ${question.description}`)
            .join('\n')}

          You should exclude them from the generated question and should not repeat them.
        `);

    this.openAiService.addSystemMessage(`
            The question should be formatted in html format.

        Just provide the html string without being wrapped inside <html> or <body> tags, or any markdown for rendering html and without any additional text or explanation.
        
        something like this is strictly prohibited and incorrect:
        \`\`\`html

        ... content HTML ...

        \`\`\``);

    const skillTestQuestion = await this.openAiService.sendPrompt(
      `A question for "${currTask.name}"`,
      {
        temperature: 0.2,
        consciseness: true,
      },
    );

    this.openAiService.clearSystemMessages();

    const cleanedUpMarkdown = skillTestQuestion
      .trim()
      .replace(/^```html/gm, '')
      .replace(/```$/gm, '');

    return {
      type: 'options',
      description: cleanedUpMarkdown,
      options: [],
    };
  }

  async generateOption({
    test,
    taskIndex,
    questionIndex,
  }: TestGeneratePromptDto): Promise<any> {
    if (!test) {
      throw new BadRequestException('Test is required');
    }

    const currTasks = test.tasks || [];
    const currTask = currTasks[taskIndex];
    if (!currTask) {
      throw new BadRequestException(`Task with index ${taskIndex} not found`);
    }
    const currQuestion = currTask.questions[questionIndex];
    if (!currQuestion) {
      throw new BadRequestException(
        `Question with index ${questionIndex} not found in task ${taskIndex}`,
      );
    }

    this.openAiService.addSystemMessage(`
            You are a professional software engineer and a senior interviewer.
          You will generate an option for the question "${currQuestion.description}".

          The option should be concise, clear, and should not exceed 100 words.
          The option should be relevant to the question and should be relevant to user that has "${test.level}" level on the current skill test.

          The option should be ${!!currQuestion.options.find((o) => o.value) ? 'incorrect' : 'correct'} answer for the question.
          `);

    if (currQuestion.options.length > 0)
      this.openAiService.addSystemMessage(`
            Below are the previously generated options:
            ${currQuestion.options
              .map((option, index) => `${index + 1}. ${option.case}`)
              .join('\n')}
            You should exclude them from the generated option and should not repeat them.
          `);

    this.openAiService.addSystemMessage(`
            The option should be formatted strictly in this format following:

            <case of the option, which is the text that will be displayed to the user> | <TRUE or FALSE, indicating whether the option is correct or not>
          `);
    const skillTestQuestionOption = await this.openAiService.sendPrompt(
      `An option for "${currQuestion.description}"`,
      {
        temperature: 0.2,
        consciseness: true,
      },
    );

    this.openAiService.clearSystemMessages();

    return {
      case: skillTestQuestionOption.split('|')[0].trim(),
      value:
        skillTestQuestionOption.split('|')[1].trim().toLowerCase() === 'true',
    };
  }

  private transactionalRepositories(entityManager: EntityManager) {
    return {
      skillTestRepository:
        this.skillTestRepository.transactional(entityManager),
      skillTestTaskRepository:
        this.skillTestTaskRepository.transactional(entityManager),
      skillTestTaskFileRepository:
        this.skillTestTaskFileRepository.transactional(entityManager),
      skillTestTaskQuestionRepository:
        this.skillTestTaskQuestionRepository.transactional(entityManager),
    };
  }
}
