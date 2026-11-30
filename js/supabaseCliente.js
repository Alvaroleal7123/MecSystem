import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Dados do projeto Supabase
const SUPABASE_URL = "https://kvwtafffhblxeyiukime.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_8hN3t6Lw0yDEvN7VYmYGpQ_OZcYeQLJ";

// Criar conexão com o Supabase
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

console.log("MecSystem: conexão inicializada!");

// Exportar conexão
export { supabase };
