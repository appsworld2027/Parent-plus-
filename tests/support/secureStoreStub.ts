// The phone's secure store does not exist in a browserless test. Every V6 screen reaches it through its frame (what waits to be sent), so it is stubbed once here.
export const getItemAsync = async (_key: string): Promise<string | null> => null;
export const setItemAsync = async (_key: string, _value: string): Promise<void> => undefined;
export const deleteItemAsync = async (_key: string): Promise<void> => undefined;
