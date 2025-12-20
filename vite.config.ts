import path from 'path';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 自定义插件：将环境变量注入到HTML中
function injectEnvToHtml(): Plugin {
  return {
    name: 'inject-env-to-html',
    transformIndexHtml(html, ctx) {
      // 获取当前模式
      const mode = ctx.server?.config.mode || 'development';
      
      // loadEnv 会按优先级加载：.env.local > .env.[mode].local > .env.[mode] > .env
      const env = loadEnv(mode, process.cwd(), '');
      
      const amapKey = env.VITE_AMAP_KEY_WEB_JS || '';
      const amapSecret = env.VITE_AMAP_SECRET || '';
      
      console.log('🔑 注入环境变量到HTML:');
      console.log('  - VITE_AMAP_KEY_WEB_JS:', amapKey ? `${amapKey.substring(0, 8)}...` : '未配置');
      console.log('  - VITE_AMAP_SECRET:', amapSecret ? `${amapSecret.substring(0, 8)}...` : '未配置');
      
      // 替换HTML中的占位符
      return html
        .replace('__AMAP_KEY__', amapKey)
        .replace('__AMAP_SECRET__', amapSecret);
    }
  };
}

export default defineConfig(({ mode }) => {
    // loadEnv 会按优先级加载：.env.local > .env.[mode].local > .env.[mode] > .env
    const env = loadEnv(mode, process.cwd(), '');
    
    console.log('📦 Vite配置加载，模式:', mode);
    console.log('  - VITE_AMAP_KEY_WEB:', env.VITE_AMAP_KEY_WEB ? '已配置' : '未配置');
    console.log('  - VITE_AMAP_KEY_WEB_JS:', env.VITE_AMAP_KEY_WEB_JS ? '已配置' : '未配置');
    
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [
        react(),
        injectEnvToHtml()
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
