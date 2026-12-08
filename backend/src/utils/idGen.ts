

export function generateItemId(storeId: number, branchId: number, count: number){
  const s = String(storeId).padStart(3, "0");   
  const b = String(branchId).padStart(4, "0"); 
  const c = String(count).padStart(2, "0");  

  return `ITM${s}${b}${c}`;
}

export function generateServiceId(storeId: number, branchId: number, itemId: number, count: number) {
  const s = String(storeId).padStart(3, "0");   
  const b = String(branchId).padStart(4, "0");   
  const i = String(itemId).padStart(2, "0");    
  const c = String(count).padStart(2, "0");      

  return `SER${s}${b}${i}${c}`;
}


export function generateEmployeeId(storeId: number, branchId: number, serial: number): string {
  const s = String(storeId).padStart(3, "0");
  const b = String(branchId).padStart(4, "0");
  const c = String(serial).padStart(2, "0");

  return `EMP${s}${b}${c}`;
}

export function generateOrderId(
  storeId: number,
  branchId: number,
  serial: number
) {
  const s = String(storeId).padStart(3, "0");
  const b = String(branchId).padStart(4, "0");

  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2); 
  const mm = String(now.getMonth() + 1).padStart(2, "0");

  const sr = String(serial).padStart(4, "0");

  return `ORD${s}${b}${yy}${mm}${sr}`;
}

export function generateInvoiceId(
  storeId: number,
  branchId: number,
  serial: number
) {
  const s = String(storeId).padStart(3, "0");
  const b = String(branchId).padStart(4, "0");

  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2); 
  const mm = String(now.getMonth() + 1).padStart(2, "0");

  const sr = String(serial).padStart(4, "0");

  return `INV${s}${b}${yy}${mm}${sr}`;
}

export function generateComplaintId(
  storeId: number,
  branchId: number,
  serial: number
) {
  const s = String(storeId).padStart(3, "0");
  const b = String(branchId).padStart(4, "0");

  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2); 
  const mm = String(now.getMonth() + 1).padStart(2, "0");

  const sr = String(serial).padStart(4, "0");

  return `CMP${s}${b}${yy}${mm}${sr}`;
}

export function generateStoreId(serial: number){
  const c = String(serial).padStart(3, "0");  

  return `ST${c}`;
}

export function generateBranchId(storeId: number, serial: number){
  const s = String(storeId).padStart(3, "0");   
  const c = String(serial).padStart(3, "0");  

  return `BR${s}${c}`;
}
