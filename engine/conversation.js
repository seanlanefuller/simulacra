/**
 * Conversation module
 * Hooks into local Ollama instance for raw LLM intelligence.
 */

const Conversation = {
    messages: [
        { role: 'system', content: 'You are a helpful assistant.' }
    ],

    async init() {
        console.log("Initializing Ollama Conversation Engine...");
    },

    async processInput(text, onChunk) {
        // Pattern Matching Intercepts
        // Basic normalization removing punctuation for easier screening
        const lowerText = text.toLowerCase().replace(/[^\w\s\+\-\*\/]/g, '').trim();
        let matchedResponse = null;
        let patternLog = null;

        // Regex Compilations
        const defineMatch = lowerText.match(/^define\s+(.+)$/i);
        const nameMatch = text.match(/my name is (.*?)(?:\.|!|$)/i);
        const cryptoMatch = lowerText.match(/price of (bitcoin|ethereum|dogecoin|litecoin|solana|cardano)/i);
        const mathMatch = lowerText.match(/(?:what is )?(\d+)\s*(\+|-|\*|\/|plus|minus|times|divided by)\s*(\d+)/i);
        const wikiMatch = lowerText.match(/^(?:who is|summarize|tell me about)\s+(.+)$/i);
        const jokeMatch = lowerText.includes('tell me a joke');
        const quoteMatch = lowerText.includes('give me a quote') || lowerText.includes('inspire me');
        const batteryMatch = lowerText.includes('battery');

        let skipHistory = false;
        let skipVoice = false;

        if (lowerText === 'help') {
            const commands = [
                "- time / what time is it",
                "- weather / what is the weather",
                "- temperature / what is the temperature",
                "- news / what is the news",
                "- define [word]",
                "- price of [crypto]",
                "- what is [math equation]",
                "- who is / summarize [topic]",
                "- tell me a joke",
                "- give me a quote / inspire me",
                "- battery"
            ];
            matchedResponse = "Here are the available commands:\n" + commands.join("\n");
            patternLog = "Exact match: 'help' -> Displayed command list.";
            skipHistory = true;
            skipVoice = true;
        } else if (lowerText === 'hello') {
            matchedResponse = "Hello, how may I help you?";
            patternLog = "Exact match: 'hello'";
        } else if (lowerText === 'what time is it' || lowerText === 'time') {
            matchedResponse = `The current time is ${new Date().toLocaleTimeString('en-US')}.`;
            patternLog = "Exact match: 'what time is it'";
        } else if (lowerText === 'what is the temperature' || lowerText === 'temperature' || lowerText === 'whats the temperature' || lowerText === 'weather' || lowerText === 'what is the weather' || lowerText === 'whats the weather') {
            try {
                const weatherRes = await fetch('https://api.open-meteo.com/v1/forecast?latitude=35.362&longitude=-86.209&current_weather=true&temperature_unit=fahrenheit');
                const weatherData = await weatherRes.json();
                const temp = Math.round(weatherData.current_weather.temperature);

                // Decode simple WMO Weather code for a richer response
                const code = weatherData.current_weather.weathercode;
                let condition = "clear";
                if (code >= 1 && code <= 3) condition = "partly cloudy";
                if (code >= 45 && code <= 48) condition = "foggy";
                if (code >= 51 && code <= 67) condition = "raining";
                if (code >= 71 && code <= 77) condition = "snowing";
                if (code >= 95) condition = "storming";

                matchedResponse = `It is currently ${condition} and ${temp} degrees Fahrenheit in Tullahoma.`;
                patternLog = `External API Intercept: Weather -> Fetched ${temp}F / Code ${code} for Tullahoma, TN`;
            } catch (err) {
                matchedResponse = "I'm sorry, I couldn't reach the weather service right now.";
                patternLog = "External API Intercept: Weather -> Network Error";
            }
        } else if (lowerText === 'news' || lowerText === 'what is the news' || lowerText === 'whats the news') {
            try {
                const newsRes = await fetch('https://saurav.tech/NewsAPI/top-headlines/category/general/us.json');
                const newsData = await newsRes.json();
                if (newsData && newsData.articles && newsData.articles.length > 0) {
                    const topArticles = newsData.articles.slice(0, 3).map(a => a.title.split(' - ')[0]);
                    matchedResponse = `Here are the top headlines for today. ${topArticles.join('. ')}.`;
                    patternLog = `External API Intercept: News -> Fetched ${topArticles.length} headlines`;
                } else {
                    matchedResponse = "I couldn't find any news headlines right now.";
                    patternLog = "External API Intercept: News -> No articles found";
                }
            } catch (err) {
                matchedResponse = "I'm sorry, I couldn't reach the news service right now.";
                patternLog = "External API Intercept: News -> Network Error";
            }
        } else if (defineMatch && defineMatch[1]) {
            const word = defineMatch[1].trim();
            try {
                const dictRes = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
                if (dictRes.ok) {
                    const dictData = await dictRes.json();
                    const definition = dictData[0].meanings[0].definitions[0].definition;
                    matchedResponse = `The definition of ${word} is: ${definition}`;
                    patternLog = `External API Intercept: Dictionary -> Fetched definition for '${word}'`;
                } else {
                    matchedResponse = `I couldn't find a definition for "${word}".`;
                    patternLog = `External API Intercept: Dictionary -> Word '${word}' not found`;
                }
            } catch (err) {
                matchedResponse = "I'm sorry, I couldn't reach the dictionary service right now.";
                patternLog = "External API Intercept: Dictionary -> Network Error";
            }
        } else if (cryptoMatch && cryptoMatch[1]) {
            try {
                const coin = cryptoMatch[1];
                const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coin}&vs_currencies=usd`);
                const data = await res.json();
                if (data[coin] && data[coin].usd) {
                    matchedResponse = `The current price of ${coin} is $${data[coin].usd}.`;
                    patternLog = `External API Intercept: Crypto -> Fetched $${data[coin].usd} for ${coin}`;
                } else throw new Error();
            } catch (err) {
                matchedResponse = "I couldn't reach the crypto network.";
                patternLog = "External API Intercept: Crypto -> Network Error";
            }
        } else if (mathMatch) {
            const num1 = parseFloat(mathMatch[1]);
            const op = mathMatch[2];
            const num2 = parseFloat(mathMatch[3]);
            let result = 0;
            if (op === '+' || op === 'plus') result = num1 + num2;
            else if (op === '-' || op === 'minus') result = num1 - num2;
            else if (op === '*' || op === 'times') result = num1 * num2;
            else if (op === '/' || op === 'divided by') result = num1 / num2;
            matchedResponse = `The answer is ${result}.`;
            patternLog = `Local Intercept: Calculator -> Parsed ${num1} ${op} ${num2}`;
        } else if (wikiMatch && wikiMatch[1]) {
            try {
                const topic = wikiMatch[1].trim();
                const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.extract) {
                        // Limit to first sentence for pure vocal response constraints
                        matchedResponse = data.extract.split('.')[0] + '.';
                        patternLog = `External API Intercept: Wikipedia -> Fetched summary for '${topic}'`;
                    } else throw new Error();
                } else throw new Error();
            } catch (e) {
                matchedResponse = "I couldn't find a Wikipedia article for that exact topic.";
                patternLog = "External API Intercept: Wikipedia -> Not Found / Failed";
            }
        } else if (jokeMatch) {
            try {
                const res = await fetch('https://official-joke-api.appspot.com/random_joke');
                const data = await res.json();
                matchedResponse = `${data.setup} ... ${data.punchline}`;
                patternLog = "External API Intercept: Joke -> Fetched random joke";
            } catch (e) {
                matchedResponse = "I'm fresh out of jokes at the moment.";
                patternLog = "External API Intercept: Joke -> Failed";
            }
        } else if (quoteMatch) {
            try {
                const res = await fetch('https://dummyjson.com/quotes/random');
                const data = await res.json();
                matchedResponse = `"${data.quote}" - ${data.author}`;
                patternLog = "External API Intercept: Quote -> Fetched random quote";
            } catch (e) {
                matchedResponse = "I can't seem to find my quote book.";
                patternLog = "External API Intercept: Quote -> Failed";
            }
        } else if (batteryMatch && navigator.getBattery) {
            try {
                const battery = await navigator.getBattery();
                const level = Math.round(battery.level * 100);
                const charging = battery.charging ? "and plugged in" : "and running on battery power";
                matchedResponse = `Your device battery is at ${level} percent ${charging}.`;
                patternLog = `Local Intercept: Telemetry -> Read battery state ${level}%`;
            } catch (e) {
                matchedResponse = "I cannot access your device's battery telemetry.";
                patternLog = "Local Intercept: Telemetry -> Failed";
            }
        } else if (nameMatch && nameMatch[1]) {
            const name = nameMatch[1].trim();
            matchedResponse = `Hello, ${name}.`;
            patternLog = `Regex pattern match: 'my name is *' -> Extracted '${name}'`;
        }

        if (matchedResponse) {
            // Append to context history so Ollama remembers this exchange if permitted
            if (!skipHistory) {
                this.messages.push({ role: 'user', content: text });
                this.messages.push({ role: 'assistant', content: matchedResponse });
                this.trimHistory();
            }

            if (onChunk) {
                // Log the intercept securely in the brain terminal
                onChunk(`[PATTERN INTERCEPT: ${patternLog}]\n`, "", true);

                // Simulate output to the chat window and standard terminal feed
                onChunk(matchedResponse, matchedResponse, false);
            }
            return skipVoice ? { text: matchedResponse, skipVoice: true } : matchedResponse; // Skip Ollama entirely
        }

        // Standard Ollama inference pipeline
        this.messages.push({ role: 'user', content: text });
        this.trimHistory();

        try {
            const response = await fetch('http://localhost:11434/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    //model: 'deepseek-r1:1.5b',
                    //model: 'llama3:latest',
                    //model: 'tinyllama:latest',
                    //model: 'smollm:135m',
                    //model: 'smollm2:360m',
                    model: 'sam860/LFM2:350m',
                    messages: this.messages,
                    stream: true
                })
            });

            if (!response.ok) {
                throw new Error(`Ollama HTTP Error: ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let fullReply = "";
            let chunkStr = "";

            // Hard limit to prevent run-away AI loops
            const MAX_RESPONSE_LENGTH = 1024;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunkStr += decoder.decode(value, { stream: true });

                let lines = chunkStr.split('\n');
                chunkStr = lines.pop(); // keep remainder

                for (let line of lines) {
                    if (line.trim() === '') continue;
                    try {
                        const data = JSON.parse(line);
                        if (data.message) {
                            const thoughtNode = data.message.thinking || data.message.reasoning_content;
                            if (thoughtNode) {
                                if (onChunk) onChunk(thoughtNode, fullReply, true);
                            }
                            if (data.message.content) {
                                const token = data.message.content;
                                fullReply += token;
                                if (onChunk) onChunk(token, fullReply, false);
                            }
                        }
                    } catch (e) {
                        // Ignore partial JSON parse errors
                    }
                }

                // Forcibly close connection if output is too long
                if (fullReply.length >= MAX_RESPONSE_LENGTH) {
                    const cutoffMessage = "...That's enough for now.";
                    fullReply += cutoffMessage;

                    if (onChunk) {
                        onChunk(`\n[SYSTEM OVERRIDE: CONNECTION SEVERED - RESPONSE EXCEEDED ${MAX_RESPONSE_LENGTH} CHARACTERS]\n`, fullReply, true);
                        onChunk(cutoffMessage, fullReply, false);
                    }
                    await reader.cancel("Length limit reached");
                    break;
                }
            }

            // Flush remaining
            if (chunkStr.trim() !== '') {
                try {
                    const data = JSON.parse(chunkStr);
                    if (data.message) {
                        const thoughtNode = data.message.thinking || data.message.reasoning_content;
                        if (thoughtNode) {
                            if (onChunk) onChunk(thoughtNode, fullReply, true);
                        }
                        if (data.message.content) {
                            fullReply += data.message.content;
                            if (onChunk) onChunk(data.message.content, fullReply, false);
                        }
                    }
                } catch (e) { }
            }

            // DeepSeek models output <think> blocks, strip them for the actual conversation
            // Handle cases where the closing tag is missing or cut off due to token limits
            let reply = fullReply.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();
            // Just in case it outputs an empty string after thinking, fallback gracefully
            if (!reply) reply = "I agree.";

            this.messages.push({ role: 'assistant', content: reply });
            return reply;

        } catch (error) {
            console.error('Ollama connection error:', error);
            // Automatically pop the user message so they can cleanly retry if the server is down
            this.messages.pop();
            return "I am disconnected from my neural network. Please ensure Ollama is running and OLLAMA_ORIGINS=\"*\" is set.";
        }
    },

    trimHistory() {
        const maxMessages = 20;
        if (this.messages.length > maxMessages + 1) {
            // Keep the system prompt at index 0, and the most recent maxMessages
            this.messages = [this.messages[0], ...this.messages.slice(-maxMessages)];
        }
    },

    clearHistory() {
        this.messages = [
            { role: 'system', content: 'You are a helpful assistant.' }
        ];
    }
};

export default Conversation;
