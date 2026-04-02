export const saveIFCToDB = async (orcamentoId: string, file: File): Promise<void> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('BIMDatabase', 1);
    
    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('ifcFiles')) {
        db.createObjectStore('ifcFiles');
      }
    };
    
    request.onsuccess = (event: any) => {
      const db = event.target.result;
      const transaction = db.transaction(['ifcFiles'], 'readwrite');
      const store = transaction.objectStore('ifcFiles');
      
      const putRequest = store.put(file, `ifc_${orcamentoId}`);
      
      putRequest.onsuccess = () => resolve();
      putRequest.onerror = () => reject(putRequest.error);
    };
    
    request.onerror = () => reject(request.error);
  });
};

export const getIFCFromDB = async (orcamentoId: string): Promise<File | null> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('BIMDatabase', 1);
    
    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('ifcFiles')) {
        db.createObjectStore('ifcFiles');
      }
    };
    
    request.onsuccess = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('ifcFiles')) {
        resolve(null);
        return;
      }
      const transaction = db.transaction(['ifcFiles'], 'readonly');
      const store = transaction.objectStore('ifcFiles');
      
      const getRequest = store.get(`ifc_${orcamentoId}`);
      
      getRequest.onsuccess = () => resolve(getRequest.result || null);
      getRequest.onerror = () => reject(getRequest.error);
    };
    
    request.onerror = () => reject(request.error);
  });
};
