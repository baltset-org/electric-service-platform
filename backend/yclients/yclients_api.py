'''
YClients API Client
Клиент для работы с yClients API
Документация: https://developers.yclients.com/ru/
'''

import os
import json
import requests
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
from pydantic import BaseModel

class YClientsConfig:
    """Конфигурация yClients API"""
    def __init__(self):
        self.api_url = os.environ.get('YCLIENTS_API_URL', 'https://api.yclients.com/api/v1')
        self.partner_token = os.environ.get('YCLIENTS_PARTNER_TOKEN')
        self.user_token = os.environ.get('YCLIENTS_USER_TOKEN')
        self.company_id = os.environ.get('YCLIENTS_COMPANY_ID')
        
        if not self.partner_token:
            raise ValueError('YCLIENTS_PARTNER_TOKEN не установлен в переменных окружения')
        if not self.company_id:
            raise ValueError('YCLIENTS_COMPANY_ID не установлен в переменных окружения')
    
    def get_headers(self, use_user_token: bool = False) -> Dict[str, str]:
        """Получить заголовки для запроса"""
        token = self.user_token if use_user_token and self.user_token else self.partner_token
        return {
            'Authorization': f'Bearer {token}, User {token}' if use_user_token else f'Bearer {self.partner_token}',
            'Accept': 'application/vnd.yclients.v2+json',
            'Content-Type': 'application/json'
        }


class YClientsAPI:
    """Клиент для работы с yClients API"""
    
    def __init__(self):
        self.config = YClientsConfig()
        self.base_url = self.config.api_url
        self.company_id = int(self.config.company_id)
        self.session = requests.Session()
        self.session.headers.update(self.config.get_headers())
    
    def _request(self, method: str, endpoint: str, **kwargs) -> Dict[str, Any]:
        """Выполнить запрос к API"""
        url = f"{self.base_url}{endpoint}"
        
        try:
            response = self.session.request(method, url, timeout=10, **kwargs)
            response.raise_for_status()
            
            if response.content:
                return response.json()
            return {}
            
        except requests.exceptions.Timeout:
            raise Exception(f'Таймаут при обращении к yClients API: {endpoint}')
        except requests.exceptions.HTTPError as e:
            error_msg = f'Ошибка HTTP {e.response.status_code} при запросе {endpoint}'
            try:
                error_data = e.response.json()
                error_msg += f": {error_data.get('error', e.response.text)}"
            except:
                error_msg += f": {e.response.text}"
            raise Exception(error_msg)
        except requests.exceptions.RequestException as e:
            raise Exception(f'Ошибка запроса к yClients API: {str(e)}')
    
    def get_client_by_phone(self, phone: str) -> Optional[Dict[str, Any]]:
        """Найти клиента по телефону"""
        try:
            # Нормализуем телефон (убираем +, пробелы, дефисы)
            normalized_phone = phone.replace('+', '').replace(' ', '').replace('-', '').replace('(', '').replace(')', '')
            
            endpoint = f"/company/{self.company_id}/clients/search"
            params = {'phone': normalized_phone}
            
            response = self._request('POST', endpoint, json=params)
            clients = response.get('data', [])
            
            if clients:
                return clients[0]  # Возвращаем первого найденного
            return None
            
        except Exception as e:
            print(f'Ошибка поиска клиента по телефону {phone}: {str(e)}')
            return None
    
    def create_client(self, name: str, phone: str, email: Optional[str] = None) -> Dict[str, Any]:
        """Создать клиента"""
        endpoint = f"/company/{self.company_id}/clients"
        
        client_data = {
            'name': name,
            'phone': phone
        }
        
        if email:
            client_data['email'] = email
        
        response = self._request('POST', endpoint, json=client_data)
        return response.get('data', {})
    
    def get_or_create_client(self, name: str, phone: str, email: Optional[str] = None) -> Dict[str, Any]:
        """Получить или создать клиента"""
        client = self.get_client_by_phone(phone)
        if client:
            return client
        return self.create_client(name, phone, email)
    
    def create_record(
        self, 
        client_id: int,
        staff_id: Optional[int] = None,
        service_id: int = None,
        datetime: str = None,
        comment: Optional[str] = None
    ) -> Dict[str, Any]:
        """Создать запись (заявку)"""
        endpoint = f"/company/{self.company_id}/book_record"
        
        record_data = {
            'client_id': client_id,
            'datetime': datetime
        }
        
        if staff_id:
            record_data['staff_id'] = staff_id
        
        if service_id:
            record_data['services'] = [{'id': service_id}]
        
        if comment:
            record_data['comment'] = comment
        
        response = self._request('POST', endpoint, json=record_data)
        return response.get('data', {})
    
    def update_record(
        self,
        record_id: int,
        staff_id: Optional[int] = None,
        datetime: Optional[str] = None,
        status: Optional[int] = None,
        comment: Optional[str] = None
    ) -> Dict[str, Any]:
        """Обновить запись"""
        endpoint = f"/company/{self.company_id}/book_record/{record_id}"
        
        update_data = {}
        
        if staff_id is not None:
            update_data['staff_id'] = staff_id
        
        if datetime:
            update_data['datetime'] = datetime
        
        if status is not None:
            update_data['attendance'] = status
        
        if comment:
            update_data['comment'] = comment
        
        response = self._request('PUT', endpoint, json=update_data)
        return response.get('data', {})
    
    def get_record(self, record_id: int) -> Dict[str, Any]:
        """Получить запись по ID"""
        endpoint = f"/company/{self.company_id}/book_record/{record_id}"
        response = self._request('GET', endpoint)
        return response.get('data', {})
    
    def delete_record(self, record_id: int) -> bool:
        """Удалить запись"""
        endpoint = f"/company/{self.company_id}/book_record/{record_id}"
        try:
            self._request('DELETE', endpoint)
            return True
        except:
            return False
    
    def get_staff_availability(self, staff_id: int, date: str) -> Dict[str, Any]:
        """Получить доступность мастера на дату"""
        endpoint = f"/company/{self.company_id}/staff/{staff_id}/available_sessions"
        params = {'date': date}
        
        response = self._request('GET', endpoint, params=params)
        return response.get('data', {})
    
    def get_available_slots(
        self, 
        service_id: int, 
        date: str,
        staff_id: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """Получить свободные слоты для услуги"""
        endpoint = f"/company/{self.company_id}/available_sessions"
        params = {
            'service_id': service_id,
            'date': date
        }
        
        if staff_id:
            params['staff_id'] = staff_id
        
        response = self._request('GET', endpoint, params=params)
        return response.get('data', {}).get('available_sessions', [])
    
    def get_services(self) -> List[Dict[str, Any]]:
        """Получить список услуг"""
        endpoint = f"/company/{self.company_id}/services"
        response = self._request('GET', endpoint)
        return response.get('data', [])
    
    def get_staff(self) -> List[Dict[str, Any]]:
        """Получить список сотрудников (мастеров)"""
        endpoint = f"/company/{self.company_id}/staff"
        response = self._request('GET', endpoint)
        return response.get('data', [])
    
    def get_statuses(self) -> List[Dict[str, Any]]:
        """Получить список статусов записей"""
        # В yClients API статусы обычно определяются через attendance field
        # Возвращаем стандартные статусы
        return [
            {'id': 0, 'title': 'Новая'},
            {'id': 1, 'title': 'Подтверждена'},
            {'id': 2, 'title': 'В работе'},
            {'id': 3, 'title': 'Завершена'},
            {'id': 4, 'title': 'Отменена'}
        ]

    def create_service_category(self, title: str, sex: int = 0) -> Dict[str, Any]:
        """
        Создать категорию услуг в YClients

        Args:
            title: Название категории
            sex: Для кого услуги (0 - все, 1 - мужчины, 2 - женщины)

        Returns:
            Dict с данными созданной категории
        """
        endpoint = f"/company/{self.company_id}/service_categories"

        category_data = {
            'title': title,
            'sex': sex,
            'weight': 0  # Порядок сортировки
        }

        response = self._request('POST', endpoint, json=category_data)
        return response.get('data', {})

    def create_service(
        self,
        title: str,
        category_id: Optional[int] = None,
        price_min: int = 0,
        price_max: int = 0,
        duration: int = 60,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Создать услугу в YClients

        Args:
            title: Название услуги
            category_id: ID категории (опционально)
            price_min: Минимальная цена
            price_max: Максимальная цена
            duration: Длительность в минутах
            **kwargs: Дополнительные параметры (sex, etc.)

        Returns:
            Dict с данными созданной услуги
        """
        endpoint = f"/company/{self.company_id}/services"

        service_data = {
            'title': title,
            'price_min': price_min,
            'price_max': price_max,
            'duration': duration,
            'sex': kwargs.get('sex', 0)
        }

        if category_id:
            service_data['category_id'] = category_id

        response = self._request('POST', endpoint, json=service_data)
        return response.get('data', {})





