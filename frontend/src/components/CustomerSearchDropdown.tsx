import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/index";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { PlusCircle } from "lucide-react";

interface Customer {
  id: number;
  name: string;
  phone: string;
  address?: string;
}

interface Props {
  value: Customer | null;
  onSelect: (c: Customer) => void;
}

export default function CustomerSearchDropdown({ onSelect }: Props) {
  const [search, setSearch] = useState("");
  const qc = useQueryClient();

  const customersQuery = useQuery({
    queryKey: ["customers", search],
    queryFn: async () => {
      const r = await api.get("/admin/customers", {
        params: { search },
      });
      return r.data as Customer[];
    },
    enabled: true,
  });

  const addCustomer = async () => {
    if (!search || search.length < 3) {
      return alert("Enter name or phone to add customer");
    }

    // create minimal new customer
    const r = await api.post("/admin/customers", {
      name: search,
      phone: search,
      address: "",
    });

    await qc.invalidateQueries({ queryKey: ["customers"] });
    onSelect(r.data);
    setSearch("");
  };

  return (
    <div className="relative">
      <Input
        placeholder="Search customers..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {search.length > 0 && (
        <div className="absolute left-0 right-0 bg-white dark:bg-neutral-800 shadow-lg rounded mt-1 max-h-52 overflow-y-auto z-20 border">
          {customersQuery.data && customersQuery.data.length > 0 ? (
            customersQuery.data.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  onSelect(c);
                  setSearch("");
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-700 cursor-pointer"
              >
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-gray-500">{c.phone}</div>
              </div>
            ))
          ) : (
            <div className="p-3 text-sm text-gray-500">No results</div>
          )}

          {/* Add new customer */}
          <div className="p-2 border-t bg-gray-50 dark:bg-neutral-700">
            <Button
              className="w-full flex items-center justify-center gap-2"
              onClick={addCustomer}
            >
              <PlusCircle className="w-4 h-4" />
              Add New Customer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
