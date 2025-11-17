import { Button } from "@/components/ui/Button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ChevronDown, Search } from "lucide-react";
import Flag from 'react-world-flags';
import { CurrencyInfo, getCurrencyGroups, getCurrencyInfo } from "@/data/currencies";

const FlagIcon = ({ currency }: { currency: CurrencyInfo }) => {
  return (
    <div className="flex items-center justify-center w-8 h-6 rounded-md overflow-hidden border border-gray-300 shadow-sm bg-gray-50">
      <Flag 
        code={currency.country}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        fallback={
          <div className="w-full h-full flex items-center justify-center" style={{ background: `linear-gradient(45deg, ${currency.color}22, ${currency.color}44)` }}>
            <span className="text-xs font-bold" style={{ color: currency.color }}>{currency.code}</span>
          </div>
        }
      />
    </div>
  );
};

export function SearchableCurrencySelector({
  value,
  onValueChange,
  open,
  onOpenChange,
  placeholder = "Select currency",
  side = 'send'
}: {
  value: string;
  onValueChange: (value: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeholder?: string;
  side?: 'send' | 'receive';
}) {
  const selectedCurrency = getCurrencyInfo(value);
  const borderColor = side === 'send' ? 'border-brand-blue/30' : 'border-brand-green/30';
  const hoverColor = side === 'send' ? 'hover:bg-brand-blue/5' : 'hover:bg-brand-green/5';
  const textColor = side === 'send' ? 'text-brand-blue' : 'text-brand-green';
  const currencyGroups = getCurrencyGroups();

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={`w-32 h-12 border-2 ${borderColor} bg-white ${hoverColor} text-lg font-bold ${textColor} shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl justify-between`}
        >
          <div className="flex items-center gap-2">
            <FlagIcon currency={selectedCurrency} />
            <span className="font-bold text-lg">{value}</span>
          </div>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0 border-2 border-gray-200 shadow-2xl rounded-xl">
        <Command>
          <div className="flex items-center px-3 py-2 border-b border-gray-200 bg-gray-50">
            <Search className="mr-2 h-4 w-4 shrink-0 text-brand-blue" />
            <CommandInput placeholder="Type to search currencies... (e.g., USD, Euro, Naira)" className="flex-1 bg-transparent border-0 focus:ring-0 text-sm" />
          </div>
          <CommandList className="max-h-[300px]">
            <CommandEmpty>No currency found.</CommandEmpty>

            <CommandGroup heading="🌟 Popular">
              {currencyGroups.popular.map((currency) => (
                <CommandItem
                  key={currency.code}
                  value={`${currency.code} ${currency.name}`}
                  onSelect={() => {
                    onValueChange(currency.code);
                    onOpenChange(false);
                  }}
                  className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-blue/10"
                >
                  <FlagIcon currency={currency} />
                  <div className="flex flex-col">
                    <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                    <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                  </div>
                  <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                </CommandItem>
              ))}
            </CommandGroup>

            {currencyGroups.africa.length > 0 && (
              <CommandGroup heading="🌍 Africa">
                {currencyGroups.africa.map((currency) => (
                  <CommandItem key={currency.code} value={`${currency.code} ${currency.name}`} onSelect={() => { onValueChange(currency.code); onOpenChange(false); }} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-green/10">
                    <FlagIcon currency={currency} />
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                      <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                    </div>
                    <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {currencyGroups.asia.length > 0 && (
              <CommandGroup heading="🌏 Asia">
                {currencyGroups.asia.map((currency) => (
                  <CommandItem key={currency.code} value={`${currency.code} ${currency.name}`} onSelect={() => { onValueChange(currency.code); onOpenChange(false); }} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-orange/10">
                    <FlagIcon currency={currency} />
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                      <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                    </div>
                    <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {currencyGroups.europe.length > 0 && (
              <CommandGroup heading="🇪🇺 Europe">
                {currencyGroups.europe.map((currency) => (
                  <CommandItem key={currency.code} value={`${currency.code} ${currency.name}`} onSelect={() => { onValueChange(currency.code); onOpenChange(false); }} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-blue/10">
                    <FlagIcon currency={currency} />
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                      <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                    </div>
                    <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {currencyGroups.americas.length > 0 && (
              <CommandGroup heading="🌎 Americas">
                {currencyGroups.americas.map((currency) => (
                  <CommandItem key={currency.code} value={`${currency.code} ${currency.name}`} onSelect={() => { onValueChange(currency.code); onOpenChange(false); }} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-green/10">
                    <FlagIcon currency={currency} />
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                      <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                    </div>
                    <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {currencyGroups.middleEast.length > 0 && (
              <CommandGroup heading="🕌 Middle East">
                {currencyGroups.middleEast.map((currency) => (
                  <CommandItem key={currency.code} value={`${currency.code} ${currency.name}`} onSelect={() => { onValueChange(currency.code); onOpenChange(false); }} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-brand-orange/10">
                    <FlagIcon currency={currency} />
                    <div className="flex flex-col">
                      <span className="font-bold text-brand-charcoal-dark text-base">{currency.code}</span>
                      <span className="text-xs text-brand-charcoal-light">{currency.name}</span>
                    </div>
                    <span className="ml-auto text-sm font-medium text-brand-charcoal-light">{currency.symbol}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}


