/* ==========================================================================
   OmniCode File Loader & Upload Ingestion Engine
   Handles Drag-and-Drop files, Folder tree ingestion, and Client-side ZIP reads
   ========================================================================== */

export class FileLoader {
  // Read standard File object as text
  static readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  // Detect language from file extension
  static getLanguageFromFilename(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    switch (ext) {
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'js':
      case 'jsx':
        return 'javascript';
      case 'rs':
        return 'rust';
      case 'py':
        return 'python';
      case 'sql':
        return 'sql';
      case 'json':
        return 'json';
      case 'md':
        return 'markdown';
      case 'html':
        return 'html';
      case 'css':
        return 'css';
      default:
        return 'text';
    }
  }

  // Process a list of uploaded files (from <input type="file" multiple> or DataTransfer)
  static async processFileList(fileList) {
    const filesMap = {};
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      // Keep relative path if webkitRelativePath is available, else use filename
      const relativePath = file.webkitRelativePath || file.name;
      
      // Skip hidden files, node_modules, binaries
      if (relativePath.includes('node_modules') || relativePath.startsWith('.') || file.size > 2 * 1024 * 1024) {
        continue;
      }

      try {
        const content = await this.readFileAsText(file);
        const language = this.getLanguageFromFilename(relativePath);
        filesMap[relativePath] = {
          language,
          content
        };
      } catch (err) {
        console.warn(`Could not read file ${relativePath}:`, err);
      }
    }
    return filesMap;
  }
}

