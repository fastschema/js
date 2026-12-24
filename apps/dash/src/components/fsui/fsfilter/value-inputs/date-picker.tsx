import { CalendarIcon, ChevronDownIcon, X } from "lucide-react";
import * as React from "react";

import {
  calendarMonths,
  formatDate,
  formatDateTime,
} from "@/components/fsui/fscommon";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface DateTimePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  showTime?: boolean;
  clearable?: boolean;
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  className,
  showTime = true,
  clearable = true,
}: DateTimePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(
    value,
  );

  // Sync with external value
  React.useEffect(() => {
    setSelectedDate(value);
  }, [value]);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) {
      setSelectedDate(undefined);
      onChange?.(undefined);
      return;
    }

    // Preserve time if we already have a selected date
    if (selectedDate && showTime) {
      date.setHours(selectedDate.getHours());
      date.setMinutes(selectedDate.getMinutes());
      date.setSeconds(selectedDate.getSeconds());
    }

    setSelectedDate(date);
    onChange?.(date);

    // Close popover if not showing time
    if (!showTime) {
      setOpen(false);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const timeValue = e.target.value;
    if (!timeValue) return;

    const [hours, minutes] = timeValue.split(":").map(Number);
    const newDate = selectedDate ? new Date(selectedDate) : new Date();

    newDate.setHours(hours);
    newDate.setMinutes(minutes);
    newDate.setSeconds(0);

    setSelectedDate(newDate);
    onChange?.(newDate);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedDate(undefined);
    onChange?.(undefined);
  };

  const formatValue = showTime ? formatDateTime : formatDate;

  const getTimeValue = () => {
    if (!selectedDate) return "";
    const hours = selectedDate.getHours().toString().padStart(2, "0");
    const minutes = selectedDate.getMinutes().toString().padStart(2, "0");
    return `${hours}:${minutes}`;
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          data-empty={!selectedDate}
          className={cn(
            "data-[empty=true]:text-muted-foreground w-full justify-start text-left font-normal",
            className,
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {selectedDate ? formatValue(selectedDate) : placeholder}
          {clearable && selectedDate && (
            <X
              className="ml-auto h-4 w-4 opacity-50 hover:opacity-100"
              onClick={handleClear}
            />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Select date"
        className="w-auto overflow-hidden p-0"
        align="start"
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          {...calendarMonths(selectedDate)}
          onSelect={handleDateSelect}
          captionLayout="dropdown"
        />
        {showTime && (
          <div className="border-t p-3">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">Time:</span>
              <Input
                type="time"
                value={getTimeValue()}
                onChange={handleTimeChange}
                className="bg-background w-auto appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const now = new Date();
                  setSelectedDate(now);
                  onChange?.(now);
                }}
              >
                Now
              </Button>
              {clearable && selectedDate && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClear}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Simple date picker without time */
export interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          data-empty={!value}
          className={cn(
            "data-[empty=true]:text-muted-foreground w-48 justify-between font-normal",
            className,
          )}
        >
          {value ? formatDate(value) : placeholder}
          <ChevronDownIcon className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Select date"
        className="w-auto overflow-hidden p-0"
        align="start"
      >
        <Calendar
          mode="single"
          selected={value}
          {...calendarMonths(value)}
          captionLayout="dropdown"
          onSelect={(date) => {
            onChange?.(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export interface DateRangePickerProps {
  value?: [Date | undefined, Date | undefined];
  onChange?: (range: [Date | undefined, Date | undefined]) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  showTime?: boolean;
}

export function DateRangePicker({
  value,
  onChange,
  placeholder: _placeholder = "Select date range",
  disabled = false,
  className,
  showTime = false,
}: DateRangePickerProps) {
  const [fromDate, toDate] = value ?? [undefined, undefined];

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <DateTimePicker
        value={fromDate}
        onChange={(date) => onChange?.([date, toDate])}
        placeholder="From"
        disabled={disabled}
        showTime={showTime}
        className="w-auto flex-1"
      />
      <span className="text-muted-foreground">to</span>
      <DateTimePicker
        value={toDate}
        onChange={(date) => onChange?.([fromDate, date])}
        placeholder="To"
        disabled={disabled}
        showTime={showTime}
        className="w-auto flex-1"
      />
    </div>
  );
}
