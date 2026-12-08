import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
export default defineConfig({plugins:[react()],resolve:{dedupe:['react','react-dom']},server:{port:5173,strictPort:true,proxy:{'/api':{target:'http://localhost:5000',changeOrigin:true}}},preview:{port:5173,strictPort:true,proxy:{'/api':{target:'http://localhost:5000',changeOrigin:true}}}});
