// import { Injectable } from '@nestjs/common';
// import OpenAI from 'openai';
// import { ChatOpenAI } from '@langchain/openai';
// import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
// import { PromptTemplate } from '@langchain/core/prompts';
// import * as pdfParse from 'pdf-parse';
// import { ChatCompletionMessageParam } from 'openai/resources/index';

// interface FileAnalysisOptions {
//   useAdvancedProcessing?: boolean;
//   chunkSize?: number;
//   chunkOverlap?: number;
//   promptType?: 'skill-test' | 'code-review' | 'documentation' | 'custom';
// }

// interface PromptConfig {
//   singleFilePrompt: string;
//   chunkAnalysisPrompt: string;
//   mapPhasePrompt: string;
//   reducePhasePrompt: string;
//   combinePrompt: string;
// }

// interface LastAnalysis {
//   fileName: string;
//   analysis: string;
//   timestamp: Date;
// }

// interface ResponseSettings {
//   temperature?: number;
//   consciseness?: boolean;
// }

// @Injectable()
// export class OpenAiService {
//   private readonly client: OpenAI;
//   private readonly langchainModel: ChatOpenAI;
//   private systemMessages: ChatCompletionMessageParam[] = [];
//   private promptConfig: PromptConfig;
//   private lastAnalysis: LastAnalysis[] = [];

//   constructor() {
//     this.client = new OpenAI({
//       apiKey: process.env.OPENAI_API_KEY,
//     });

//     this.langchainModel = new ChatOpenAI({
//       openAIApiKey: process.env.OPENAI_API_KEY,
//       modelName: 'gpt-4o',
//       temperature: 0.2,
//       maxTokens: 4096,
//     });
//   }

//   async sendPrompt(
//     prompt: string,
//     settings?: ResponseSettings,
//   ): Promise<string> {
//     const { temperature = 0.2, consciseness = true } = settings || {};

//     const messages: ChatCompletionMessageParam[] = [];

//     if (consciseness) {
//       messages.push({
//         role: 'system',
//         content: this.getDefaultSystemMessage(),
//       });
//     }

//     if (this.systemMessages.length > 0) {
//       messages.push(...this.systemMessages);
//     }

//     messages.push({
//       role: 'user',
//       content: prompt,
//     });

//     const response = await this.client.chat.completions.create({
//       model: 'gpt-4o',
//       messages,
//       temperature,
//     });

//     return response.choices[0].message?.content?.trim() || '';
//   }

//   addSystemMessage(message: string): void {
//     this.systemMessages.push({
//       role: 'system',
//       content: message,
//     });
//   }

//   clearSystemMessages(): void {
//     this.systemMessages = [];
//   }

//   /**
//    * Extract text content from PDF buffer
//    */
//   private async extractTextFromPdf(buffer: Buffer): Promise<string> {
//     try {
//       const data = await pdfParse(buffer);
//       return data.text;
//     } catch (error) {
//       console.error('Error extracting text from PDF:', error);
//       throw new Error('Failed to extract text from PDF file');
//     }
//   }

//   /**
//    * Detect if content is a PDF and extract text if needed
//    */
//   private async processFileContent(
//     fileContent: string,
//     fileName?: string,
//   ): Promise<string> {
//     // Check if the file is a PDF by file extension
//     if (fileName && fileName.toLowerCase().endsWith('.pdf')) {
//       console.log('PDF file detected by filename, extracting text content...');
//       // Content should be base64 encoded for PDFs
//       const buffer = Buffer.from(fileContent, 'base64');
//       return await this.extractTextFromPdf(buffer);
//     }

//     // Check if content looks like binary PDF data (starts with %PDF-)
//     if (fileContent.startsWith('%PDF-') || fileContent.includes('%PDF-')) {
//       console.log('PDF content detected by header, extracting text...');
//       // Convert string to buffer for PDF parsing
//       const buffer = Buffer.from(fileContent, 'binary');
//       return await this.extractTextFromPdf(buffer);
//     }

//     // Check if content is base64 encoded (common for file uploads)
//     try {
//       const decoded = Buffer.from(fileContent, 'base64');
//       const decodedString = decoded.toString('binary');
//       if (decodedString.startsWith('%PDF-')) {
//         console.log('PDF content detected in base64, extracting text...');
//         return await this.extractTextFromPdf(decoded);
//       }
//     } catch (error) {
//       // Not base64, continue with normal processing
//     }

//     // Return content as-is for non-PDF files
//     return fileContent;
//   }

//   /**
//    * Advanced file analysis using LangChain for intelligent document processing
//    */
//   async analyzePdfFile(
//     file: any,
//     options: FileAnalysisOptions = {},
//   ): Promise<string> {
//     const {
//       useAdvancedProcessing = true,
//       chunkSize = 10000, // Much smaller chunks to be safe
//       chunkOverlap = 1000,
//     } = options;

//     // For PDF files, we need to handle them differently
//     let fileContent: string;
//     if (file.originalname && file.originalname.toLowerCase().endsWith('.pdf')) {
//       console.log('Processing PDF file:', file.originalname);
//       // For PDFs, we'll pass the buffer as a base64 string and let the service handle extraction
//       fileContent = file.buffer.toString('base64');
//     } else {
//       throw new Error(
//         'Unsupported file type. Only PDF files are supported for analysis.',
//       );
//     }

//     const fileName = file.originalname;

//     const lastAnalysis = this.getLastAnalysis(fileName);
//     if (lastAnalysis) {
//       console.log('Returning cached analysis for file:', fileName);
//       return lastAnalysis.analysis;
//     }

//     // Process file content - extract text from PDF if needed
//     console.log('Processing file content...');
//     const processedContent = await this.processFileContent(
//       fileContent,
//       fileName,
//     );

//     if (processedContent !== fileContent) {
//       console.log(
//         'PDF text extracted successfully, length:',
//         processedContent.length,
//       );
//     }

//     const estimatedTokens = this.estimateTokenCount(processedContent);
//     // Account for prompt template overhead - add significant buffer
//     const promptOverhead = 2000; // Conservative estimate for prompt template
//     const totalEstimatedTokens = estimatedTokens + promptOverhead;
//     const maxSingleRequestTokens = 20000; // Much more conservative limit

//     console.log('File content tokens:', estimatedTokens);
//     console.log('Total estimated tokens (with prompt):', totalEstimatedTokens);

//     if (totalEstimatedTokens <= maxSingleRequestTokens) {
//       console.log('Processing as a single file due to token limit');
//       const analysis = await this.processSingleFile(processedContent);
//       this.addLastAnalysis(fileName, analysis);
//       return analysis;
//     }

//     if (!useAdvancedProcessing) {
//       console.log('Using basic chunking due to advanced processing disabled');
//       const analysis = await this.processWithBasicChunking(
//         processedContent,
//         chunkSize,
//         chunkOverlap,
//       );
//       this.addLastAnalysis(fileName, analysis);
//       return analysis;
//     }

//     console.log('Using MapReduce processing for large file');
//     const analysis = await this.processWithMapReduce(
//       processedContent,
//       chunkSize,
//       chunkOverlap,
//     );
//     this.addLastAnalysis(fileName, analysis);
//     return analysis;
//   }

//   private async processSingleFile(fileContent: string): Promise<string> {
//     const promptConfig = this.getPromptConfig();
//     const systemMessage = this.getDefaultSystemMessage();
//     const prompt = PromptTemplate.fromTemplate(
//       `${systemMessage}\n\n${promptConfig.singleFilePrompt}`,
//     );
//     const formattedPrompt = await prompt.format({ fileContent });
//     const result = await this.langchainModel.invoke(formattedPrompt);

//     return result.content as string;
//   }

//   private async processWithBasicChunking(
//     fileContent: string,
//     chunkSize: number,
//     chunkOverlap: number,
//   ): Promise<string> {
//     const promptConfig = this.getPromptConfig();
//     const systemMessage = this.getDefaultSystemMessage();

//     const textSplitter = new RecursiveCharacterTextSplitter({
//       chunkSize,
//       chunkOverlap,
//       separators: ['\n\n\n', '\n\n', '\n', ' ', ''],
//     });

//     const docs = await textSplitter.createDocuments([fileContent]);

//     const analyses: string[] = [];
//     for (let i = 0; i < docs.length; i++) {
//       const doc = docs[i];
//       const chunkPrompt = PromptTemplate.fromTemplate(
//         `${systemMessage}\n\n${promptConfig.chunkAnalysisPrompt}`,
//       );

//       const formattedPrompt = await chunkPrompt.format({
//         content: doc.pageContent,
//         chunkIndex: i + 1,
//         totalChunks: docs.length,
//       });
//       const result = await this.langchainModel.invoke(formattedPrompt);
//       analyses.push(result.content as string);

//       // Small delay to respect rate limits
//       if (i < docs.length - 1) {
//         await new Promise((resolve) => setTimeout(resolve, 1000));
//       }
//     }

//     return this.combineAnalyses(analyses);
//   }

//   private async processWithMapReduce(
//     fileContent: string,
//     chunkSize: number,
//     chunkOverlap: number,
//   ): Promise<string> {
//     const promptConfig = this.getPromptConfig();
//     const systemMessage = this.getDefaultSystemMessage();

//     const textSplitter = new RecursiveCharacterTextSplitter({
//       chunkSize,
//       chunkOverlap,
//       separators: ['\n\n\n', '\n\n', '\n', ' ', ''],
//     });

//     const docs = await textSplitter.createDocuments([fileContent]);

//     // Map phase
//     const mapPrompt = PromptTemplate.fromTemplate(
//       `${systemMessage}\n\n${promptConfig.mapPhasePrompt}`,
//     );
//     const mapResults: string[] = [];
//     const batchSize = 5;

//     for (let i = 0; i < docs.length; i += batchSize) {
//       const batch = docs.slice(i, i + batchSize);
//       const batchPromises = batch.map(async (doc) => {
//         const formattedPrompt = await mapPrompt.format({
//           content: doc.pageContent,
//         });
//         const result = await this.langchainModel.invoke(formattedPrompt);
//         return result.content as string;
//       });

//       const batchResults = await Promise.all(batchPromises);
//       mapResults.push(...batchResults);

//       if (i + batchSize < docs.length) {
//         await new Promise((resolve) => setTimeout(resolve, 2000));
//       }
//     }

//     // Reduce phase
//     const reducePrompt = PromptTemplate.fromTemplate(
//       `${systemMessage}\n\n${promptConfig.reducePhasePrompt}`,
//     );

//     const combinedExtracts = mapResults.join('\n\n---\n\n');
//     const formattedReducePrompt = await reducePrompt.format({
//       extracts: combinedExtracts,
//     });
//     const finalResult = await this.langchainModel.invoke(formattedReducePrompt);

//     return finalResult.content as string;
//   }

//   private async combineAnalyses(analyses: string[]): Promise<string> {
//     const promptConfig = this.getPromptConfig();
//     const systemMessage = this.getDefaultSystemMessage();
//     const combinePrompt = PromptTemplate.fromTemplate(
//       `${systemMessage}\n\n${promptConfig.combinePrompt}`,
//     );

//     const formattedPrompt = await combinePrompt.format({
//       analyses: analyses.join('\n\n--- Analysis ---\n\n'),
//     });
//     const result = await this.langchainModel.invoke(formattedPrompt);

//     return result.content as string;
//   }

//   private estimateTokenCount(text: string): number {
//     return Math.ceil(text.length / 3.5);
//   }

//   private getDefaultSystemMessage(): string {
//     return `You are a concise assistant.
// Only respond with the exact answer to the user's question.
// Do not add introductions, summaries, confirmations, pleasantries, or follow-up questions.
// Do not explain unless asked. No "Sure", "Of course", or "Here's the answer".
// Only output what is asked for.`;
//   }

//   setPromptConfig(promptType: 'default' | 'skill-test' = 'default'): void {
//     const promptTemplates: Record<string, PromptConfig> = {
//       default: {
//         singleFilePrompt: `
//           Analyze the provided content and provide a comprehensive overview.
          
//           Please examine and identify:
//           - Main purpose and functionality
//           - Key components, concepts, or topics covered
//           - Technical aspects, languages, frameworks, or tools mentioned
//           - Structure and organization
//           - Important details and notable features
//           - Potential use cases or applications
          
//           Provide a clear, structured analysis that captures the essence and important details of the content.

//           Content:
//           {fileContent}
//         `,
//         chunkAnalysisPrompt: `
//           Analyze this content section ({chunkIndex}/{totalChunks}) from a larger document.
          
//           For this section, identify:
//           - Main topics and themes
//           - Key concepts or functionality
//           - Important details and components
//           - Technical elements or specifications
//           - Notable patterns or structures
          
//           Provide a concise but comprehensive analysis of this section.
          
//           Content Section:
//           {content}
//         `,
//         mapPhasePrompt: `
//           Extract key information and insights from this content section:
          
//           Identify and extract:
//           1. Primary topics and subjects
//           2. Technical components and tools
//           3. Important concepts and methodologies
//           4. Structural elements and patterns
//           5. Key details and specifications
          
//           Focus on extracting factual information and important insights.
          
//           Content Section:
//           {content}
//         `,
//         reducePhasePrompt: `
//           Synthesize the following content analysis extracts into a unified comprehensive summary.
          
//           Create a cohesive analysis that covers:
//           - Overall themes and primary purposes
//           - Complete technical landscape and components
//           - Key concepts and methodologies identified
//           - Structural patterns and organization
//           - Important details and specifications
//           - Common elements and recurring patterns
          
//           Analysis Extracts:
//           {extracts}
//         `,
//         combinePrompt: `
//           Combine these analysis results into a final comprehensive summary:
          
//           {analyses}
          
//           Provide a unified analysis that includes:
//           - Complete overview of content and purpose
//           - Technical components and tools identified
//           - Key concepts and important details
//           - Structural organization and patterns
//           - Notable features and characteristics
//           - Summary of main insights and findings
//         `,
//       },
//       'skill-test': {
//         singleFilePrompt: `
//           You are analyzing the CONTENT of a document for skill test generation.
          
//           Read through the content and identify:
//           - Main topics and concepts covered
//           - Technical skills and knowledge areas discussed
//           - Programming languages, technologies, or frameworks mentioned
//           - Key learning objectives or educational content
//           - Areas suitable for creating test questions
          
//           Provide a comprehensive analysis of the SUBJECT MATTER that will be used to generate relevant skill test questions.

//           Content:
//           {fileContent}
//         `,
//         chunkAnalysisPrompt: `
//           Analyze this code chunk ({chunkIndex}/{totalChunks}) from a larger file for skill test generation.
          
//           Focus on:
//           - Technologies and frameworks used in this section
//           - Key functionality and patterns
//           - Skills required to understand this code
          
//           Keep analysis concise but informative.
          
//           Code Chunk:
//           {content}
//         `,
//         mapPhasePrompt: `
//           Extract key information from this code section for skill test generation:
          
//           Extract:
//           1. Technologies/frameworks/libraries used
//           2. Programming concepts and patterns
//           3. Skill requirements (beginner/intermediate/advanced)
//           4. Testable code elements
          
//           Be concise and focus on extractable facts.
          
//           Code Section:
//           {content}
//         `,
//         reducePhasePrompt: `
//           Synthesize the following code analysis extracts into a comprehensive summary for skill test generation.
          
//           Create a unified analysis covering:
//           - Overall technology stack and frameworks
//           - Main functionality and architectural patterns
//           - Required skill levels and knowledge areas
//           - Key concepts suitable for testing
          
//           Analysis Extracts:
//           {extracts}
//         `,
//         combinePrompt: `
//           Combine these code analysis results into a comprehensive summary for skill test generation:
          
//           {analyses}
          
//           Provide a unified analysis with:
//           - Complete technology stack
//           - Overall functionality and patterns
//           - Required skills and knowledge areas
//           - Key testable concepts
//         `,
//       },
//     };

//     if (promptTemplates[promptType]) {
//       this.promptConfig = promptTemplates[promptType];
//     } else {
//       throw new Error(
//         `Unknown prompt type: ${promptType}. Available types: ${Object.keys(
//           promptTemplates,
//         ).join(', ')}`,
//       );
//     }
//   }

//   private getPromptConfig(): PromptConfig {
//     if (!this.promptConfig) {
//       this.setPromptConfig('default');
//     }

//     return this.promptConfig;
//   }

//   private addLastAnalysis(fileName: string, analysis: string): void {
//     this.lastAnalysis.push({
//       fileName,
//       analysis,
//       timestamp: new Date(),
//     });
//     // Keep only the last 10 analyses
//     if (this.lastAnalysis.length > 10) {
//       this.lastAnalysis.shift();
//     }
//   }

//   private getLastAnalysis(fileName: string): LastAnalysis | undefined {
//     return this.lastAnalysis.find((analysis) => analysis.fileName === fileName);
//   }
// }
